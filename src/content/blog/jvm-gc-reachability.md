---
title: 'JVM은 어떤 객체를 지울까: GC 루트에서 닿는지 직접 확인하기'
description: 'GC는 참조가 남았는지가 아니라 GC 루트에서 닿을 수 있는지로 지울 객체를 고른다. 순환 참조, 메모리 누수, SoftReference와 WeakReference를 작은 예제와 GC 로그로 확인했다.'
pubDate: '2021-10-26'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'JVM', 'GC']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'GC 루트'
draft: false
publishAt: '2026-12-21'
---

> JVM은 어떤 객체를 지울까?

자바에서는 객체를 직접 해제하지 않는다. 쓰지 않는 객체는 가비지 컬렉터(GC)가 알아서 치운다. 그러면 GC는 "쓰지 않는다"를 어떻게 알아낼까. [지난 글](/blog/java-program-execution)처럼 JDK 17에서 작은 예제를 돌려 보며 확인한다. 기본 GC인 G1 기준이다.

## 기준은 GC 루트에서 닿을 수 있는가다

GC는 항상 살아 있다고 보는 출발점 몇 군데를 GC 루트로 두고, 거기서 참조를 따라가 닿는 객체는 남기고 닿지 않는 객체는 지운다. 이렇게 루트에서 닿을 수 있는지를 도달 가능성(reachability)이라고 한다. 대표적인 GC 루트는 다음과 같다.

- 실행 중인 스레드의 스택 프레임에 있는 지역 변수와 피연산자 스택
- 로드된 클래스의 static 필드
- 살아 있는 스레드 객체, JNI 코드가 잡고 있는 참조

네 가지 경우를 한 프로그램에 넣어 확인했다. 객체가 수거됐는지는 `WeakReference`로 본다. `WeakReference`는 객체를 가리키기는 하지만 GC가 객체를 남길 이유로 치지 않는 참조라서, 객체가 수거되면 `get()`이 `null`을 돌려준다.

```java
import java.lang.ref.WeakReference;

public class Reach {
    static Object kept;

    static class Node {
        Node next;
    }

    public static void main(String[] args) {
        Object local = new Object();
        WeakReference<Object> byLocal = new WeakReference<>(local);

        kept = new Object();
        WeakReference<Object> byStatic = new WeakReference<>(kept);

        WeakReference<Object> byNobody = new WeakReference<>(new Object());

        Node a = new Node();
        Node b = new Node();
        a.next = b;
        b.next = a;
        WeakReference<Node> byCycle = new WeakReference<>(a);
        a = null;
        b = null;

        System.gc();

        System.out.println("지역 변수가 가리키는 객체: " + state(byLocal));
        System.out.println("static 필드가 가리키는 객체: " + state(byStatic));
        System.out.println("아무도 가리키지 않는 객체: " + state(byNobody));
        System.out.println("서로만 가리키는 두 객체: " + state(byCycle));
        System.out.println("local은 아직 쓰는 중: " + local.getClass().getSimpleName());
    }

    static String state(WeakReference<?> ref) {
        return ref.get() == null ? "수거됨" : "남아 있음";
    }
}
```

```text
지역 변수가 가리키는 객체: 남아 있음
static 필드가 가리키는 객체: 남아 있음
아무도 가리키지 않는 객체: 수거됨
서로만 가리키는 두 객체: 수거됨
local은 아직 쓰는 중: Object
```

세 번 돌려도, 인터프리터만 쓰는 `-Xint`나 처음부터 JIT 컴파일하는 `-Xcomp`로 돌려도 결과는 같았다.

지역 변수와 static 필드는 GC 루트라서 그 객체는 남았다. 아무도 가리키지 않는 객체는 수거됐다. 여기까지는 예상대로다.

눈여겨볼 줄은 네 번째 줄이다. `a`와 `b`는 서로를 가리키고 있으니 각자 참조가 하나씩 남아 있다. 참조 개수를 세는 방식이었다면 둘 다 0이 되지 않아 영원히 남는다. 그런데 결과는 수거됨이다. 루트에서 출발해 `a`나 `b`에 닿는 길이 없으니, 서로 몇 번을 가리키든 지울 대상이 된다.

![왼쪽 GC 루트(스택 프레임의 지역 변수 local, static 필드 Reach.kept)에서 화살표가 힙의 객체 두 개로 이어져 이 둘은 남는다. 아무도 가리키지 않는 객체와, 서로만 가리키는 Node a와 Node b는 루트에서 닿는 길이 없어 수거된다.](/posts/jvm-gc-reachability/roots.webp)

예제 끝에서 `local`을 한 번 더 쓴 데는 이유가 있다. Java 언어 명세(JLS 12.6.1)는 최적화 과정에서 더 이상 쓰이지 않는 지역 변수를 살아 있는 참조로 치지 않아도 된다고 허용한다. 이 짧은 예제에서는 차이가 나지 않았지만, 변수가 아직 스코프 안에 있다는 사실만으로 객체가 남는다고 보장되지는 않는다.

`System.gc()`도 GC를 요청할 뿐 실행을 보장하지는 않는다. 이 예제에서는 기본 설정이라 바로 수거가 일어났지만, `-XX:+DisableExplicitGC` 같은 옵션을 주면 아무 일도 하지 않는다.

## 루트에서 닿으면 다시 쓰지 않아도 남는다

자바에서 메모리 누수라고 부르는 일은 대개 이 경우다. 100KB 배열을 2,000개 만드는 프로그램을 두 가지로 돌렸다. 하나는 만든 배열을 바로 버리고, 다른 하나는 static 리스트에 넣어 둔다.

```java
import java.util.ArrayList;
import java.util.List;

public class Leak {
    static final List<byte[]> cache = new ArrayList<>();

    public static void main(String[] args) {
        boolean keep = args.length > 0;
        for (int i = 1; i <= 2_000; i++) {
            byte[] chunk = new byte[100 * 1024];
            if (keep) cache.add(chunk);
        }
        System.out.println("끝, cache 크기 = " + cache.size());
    }
}
```

힙을 64MB로 묶고(`-Xmx64m`) `-Xlog:gc`로 GC 로그를 켰다. 로그의 `22M->0M(64M)`은 GC 전 사용량, GC 후 사용량, 전체 힙 크기다. 먼저 배열을 버리는 쪽이다.

```text
[0.055s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 22M->0M(64M) 0.600ms
[0.059s][info][gc] GC(1) Pause Young (Normal) (G1 Evacuation Pause) 31M->0M(64M) 0.624ms
[0.062s][info][gc] GC(2) Pause Young (Normal) (G1 Evacuation Pause) 37M->0M(64M) 0.493ms
...
끝, cache 크기 = 0
```

모두 합치면 200MB 가까이 만들었지만 64MB 힙으로 끝까지 돌았다. GC가 돌 때마다 사용량이 0M으로 돌아간다. 만든 배열에 닿는 길이 없으니 전부 지운 것이다.

static 리스트에 넣어 두는 쪽은 이렇다.

```text
[0.066s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 22M->21M(64M) 6.839ms
[0.071s][info][gc] GC(1) Pause Young (Normal) (G1 Evacuation Pause) 31M->31M(64M) 3.592ms
[0.074s][info][gc] GC(2) Pause Young (Concurrent Start) (G1 Evacuation Pause) 38M->38M(64M) 2.627ms
...
[0.100s][info][gc] GC(16) Pause Full (G1 Compaction Pause) 63M->63M(64M) 1.667ms
[0.107s][info][gc] GC(17) Pause Full (G1 Compaction Pause) 63M->62M(64M) 6.670ms
...
Exception: java.lang.OutOfMemoryError thrown from the UncaughtExceptionHandler in thread "main"
```

GC는 오히려 더 자주 돌았다. 처음에는 Young GC를 하다가 힙 전체를 훑는 Full GC까지 했다. 그래도 GC 후 사용량이 GC 전과 거의 같다. `cache`는 static 필드, 곧 GC 루트이고 배열은 모두 그 리스트를 거쳐 닿는다. 지울 수 있는 객체가 없으니 GC를 몇 번 돌려도 소용이 없고, 결국 `OutOfMemoryError`로 끝났다. 오류를 출력하는 처리기마저 메모리를 얻지 못해 스택 트레이스 없이 한 줄만 찍혔다.

그래서 `OutOfMemoryError`를 만나면 GC 설정보다 먼저 무엇이 그 객체들을 붙잡고 있는지 찾아야 한다. static 컬렉션에 넣고 빼지 않는 캐시, 등록만 하고 해제하지 않는 리스너, 스레드 풀 스레드에 남은 `ThreadLocal` 값이 흔한 예다.

## 덜 강한 참조: SoftReference와 WeakReference

모든 참조가 객체를 똑같이 붙잡지는 않는다. 보통의 참조(강한 참조) 말고도 `java.lang.ref` 패키지에 GC가 객체를 남길지 정할 때 덜 강하게 치는 참조가 있다. 위에서 확인용으로 쓴 `WeakReference`가 그중 하나다. 10MB 배열 두 개를 각각 `SoftReference`와 `WeakReference`로만 가리키게 하고, 힙 64MB에서 돌렸다.

```java
import java.lang.ref.SoftReference;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

public class Refs {
    public static void main(String[] args) {
        SoftReference<byte[]> soft = new SoftReference<>(new byte[10 * 1024 * 1024]);
        WeakReference<byte[]> weak = new WeakReference<>(new byte[10 * 1024 * 1024]);

        System.gc();
        System.out.println("System.gc() 뒤  soft: " + (soft.get() != null) + ", weak: " + (weak.get() != null));

        List<byte[]> hog = new ArrayList<>();
        try {
            while (true) {
                hog.add(new byte[1024 * 1024]);
                if (soft.get() == null) {
                    System.out.println("soft가 비워진 시점: " + hog.size() + "MB를 더 잡았을 때");
                    break;
                }
            }
        } catch (OutOfMemoryError e) {
            System.out.println("OOM, soft: " + (soft.get() != null));
        }
    }
}
```

```text
System.gc() 뒤  soft: true, weak: false
soft가 비워진 시점: 26MB를 더 잡았을 때
```

`WeakReference`만 남은 배열은 첫 GC에서 바로 수거됐다. `SoftReference`만 남은 배열은 그 GC에서 살아남았고, 다른 배열로 메모리를 26MB 더 채워 힙이 부족해지자 그제야 수거됐다. `SoftReference` 문서는 `OutOfMemoryError`를 던지기 전에 소프트 참조만 남은 객체를 반드시 비운다고 약속한다. 그래서 메모리가 넉넉할 때는 남겨 두고 모자라면 버려도 되는 캐시에 쓴다. `WeakReference`는 키 객체가 다른 곳에서 더 쓰이지 않으면 항목도 같이 사라지는 `WeakHashMap`의 바탕이 된다.

다만 GC가 언제 소프트 참조를 비울지는 JVM이 정한다. 26MB라는 숫자는 이 환경에서 잰 값일 뿐이고, 캐시 크기를 맞추고 싶다면 크기 제한이 있는 캐시를 쓰는 편이 예측하기 쉽다.

## 정리

1. GC는 참조 개수가 아니라 GC 루트(스택의 지역 변수, static 필드, 살아 있는 스레드 등)에서 닿을 수 있는지로 남길 객체를 고른다.
2. 그래서 서로만 가리키는 객체 묶음도 루트에서 닿지 않으면 수거된다. 순환 참조는 누수가 아니다.
3. 반대로 루트에서 닿는 객체는 다시 쓰지 않더라도 남는다. 자바의 메모리 누수는 대부분 static 컬렉션처럼 오래 사는 객체가 붙잡고 있는 경우다.
4. `WeakReference`는 GC가 남길 이유로 치지 않고, `SoftReference`는 메모리가 모자랄 때 비운다. 둘 다 언제 비울지는 GC가 정한다.

## 참고한 문서

- 닿지 않는 객체를 쓰레기로 보는 기준: [GC 튜닝 가이드](https://docs.oracle.com/en/java/javase/17/gctuning/garbage-collector-implementation.html)
- 더 쓰지 않는 지역 변수의 취급: [자바 언어 명세 12.6.1](https://docs.oracle.com/javase/specs/jls/se17/html/jls-12.html#jls-12.6.1)
- 강한 참조와 약한 참조의 구분: [`java.lang.ref` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/ref/package-summary.html)
- `OutOfMemoryError` 전에 비운다는 약속: [`SoftReference` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/ref/SoftReference.html)
- 키가 쓰이지 않으면 사라지는 항목: [`WeakHashMap` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/WeakHashMap.html)
