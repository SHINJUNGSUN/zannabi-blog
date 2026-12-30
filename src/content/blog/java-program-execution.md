---
title: '자바 프로그램은 어떻게 실행될까: javac부터 JIT까지 직접 확인하기'
description: 'javac는 바이트코드를 만들고, JVM은 클래스를 처음 쓰일 때 읽어 들여 인터프리터로 실행하다가 자주 도는 코드만 JIT로 기계어로 바꾼다. 이 흐름을 작은 예제 세 개로 확인했다.'
pubDate: '2021-10-12'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'JVM']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'javac → JIT'
draft: false
publishAt: '2026-12-21'
---

> 자바 프로그램은 어떻게 실행될까?

"컴파일해서 JVM이 실행한다"까지는 바로 나오는데, JVM 안에서 무슨 일이 어떤 순서로 일어나는지는 설명이 흐려진다. 그래서 외운 답 대신 직접 돌려 본 결과로 답을 적는다. 실행 환경은 JDK 17이다.

![Hello.java가 javac로 컴파일되어 바이트코드 Hello.class가 되고, java Hello로 실행하면 JVM의 클래스 로더가 클래스를 처음 쓰일 때 로딩, 링킹, 초기화한 뒤, 실행 엔진의 인터프리터가 바이트코드를 해석해 실행하다가 자주 도는 코드만 JIT 컴파일러가 기계어로 바꾸는 흐름도](/posts/java-program-execution/flow.webp)

## javac는 바이트코드를 만든다

출발점은 덧셈 하나를 하는 프로그램이다.

```java
public class Hello {
    public static void main(String[] args) {
        int sum = add(1, 2);
        System.out.println("sum = " + sum);
    }

    static int add(int a, int b) {
        return a + b;
    }
}
```

`javac Hello.java`를 실행하면 `Hello.class`가 생긴다. 이 파일은 CPU가 바로 읽는 기계어가 아니다. `javap -c`로 열어 보면 JVM이 읽는 명령이 들어 있다.

```text
public static void main(java.lang.String[]);
  Code:
     0: iconst_1
     1: iconst_2
     2: invokestatic  #7      // Method add:(II)I
     5: istore_1
     6: getstatic     #13     // Field java/lang/System.out:Ljava/io/PrintStream;
     9: iload_1
    10: invokedynamic #19, 0  // InvokeDynamic #0:makeConcatWithConstants:(I)Ljava/lang/String;
    15: invokevirtual #23     // Method java/io/PrintStream.println:(Ljava/lang/String;)V
    18: return

static int add(int, int);
  Code:
     0: iload_0
     1: iload_1
     2: iadd
     3: ireturn
```

`iconst_1`, `iconst_2`가 1과 2를 스택에 올리고, `invokestatic`이 `add`를 부른다. `add` 안에서는 `iload`로 두 인자를 올린 뒤 `iadd`로 더하고 `ireturn`으로 돌려준다. 이 명령은 특정 CPU가 아니라 JVM을 위한 것이고, 레지스터 대신 피연산자 스택을 써서 CPU마다 다른 레지스터 구성도 가정하지 않는다. 그래서 운영체제에 맞는 JVM만 있으면 같은 `.class` 파일이 Windows에서도 Linux에서도 돈다.

문자열 이어 붙이기가 `invokedynamic`으로 바뀐 점도 보인다. Java 9부터 `+` 연산은 `StringBuilder` 코드로 풀리지 않고, 실행 시점에 연결 방법을 정하는 호출로 컴파일된다.

## 클래스는 처음 쓰일 때 읽힌다

`java Hello`를 실행하면 JVM이 뜨고 클래스 로더가 `Hello`를 읽는다. 이때 프로그램에 필요한 클래스를 한꺼번에 읽지는 않는다. 확인용으로 중첩 클래스 두 개를 둔 프로그램을 만들었다.

```java
public class Lazy {
    static class Config {
        static final int VERSION = 1;          // 컴파일 시점 상수
        static int loadedAt = stamp("Config");  // 실행해야 알 수 있는 값
    }

    static class Report {
        static { System.out.println("Report 초기화"); }
        static void print() { System.out.println("Report.print()"); }
    }

    static int stamp(String name) {
        System.out.println(name + " 초기화");
        return 42;
    }

    public static void main(String[] args) {
        System.out.println("main 시작");
        System.out.println("VERSION = " + Config.VERSION);
        System.out.println("---");
        System.out.println("loadedAt = " + Config.loadedAt);
        System.out.println("---");
        if (args.length > 0) Report.print();
        System.out.println("main 끝");
    }
}
```

`-Xlog:class+load` 옵션을 주면 클래스가 읽히는 순간이 로그로 남는다. 인자 없이 실행한 결과에서 이 프로그램의 클래스만 추리면 다음과 같다.

```text
[0.033s][info][class,load] Lazy source: file:/.../jvm/
main 시작
VERSION = 1
---
[0.033s][info][class,load] Lazy$Config source: file:/.../jvm/
Config 초기화
loadedAt = 42
---
main 끝
```

`Lazy$Report`는 끝까지 읽히지 않았다. 인자를 하나 주고 실행해 `Report.print()`가 불리게 하면 그제야 로그에 나타난다.

```text
[0.041s][info][class,load] Lazy$Report source: file:/.../jvm/
Report 초기화
Report.print()
```

JDK 자체 클래스도 같은 방식으로 필요한 만큼 읽는다. `Hello` 하나를 실행할 때 읽힌 클래스는 527개였고, 그중 511개는 `source: shared objects file`로 표시됐다. JDK가 자주 쓰는 클래스를 미리 처리해 둔 공유 아카이브(CDS)에서 가져왔다는 뜻이다. 구동 시간을 줄이려고 클래스 파일을 매번 새로 해석하지 않는다.

## 로딩, 링킹, 초기화

클래스 하나가 쓰일 수 있게 되기까지는 세 단계를 거친다.

1. **로딩**: 클래스 로더가 `.class`의 바이트를 읽어 JVM 안에 클래스 정보를 만든다. 이 정보는 메서드 영역(HotSpot에서는 Metaspace)에 놓인다.
2. **링킹**: 바이트코드가 규칙에 맞는지 검증하고, static 필드에 기본값(0, null) 자리를 잡고, 상수 풀의 이름 참조를 실제 대상과 잇는다.
3. **초기화**: static 필드에 적은 값을 넣고 static 블록을 실행한다. 바이트코드로는 `<clinit>` 메서드다.

위 실행 결과에서 눈여겨볼 곳은 `VERSION = 1`이 찍힌 시점이다. `Config.VERSION`을 읽었는데도 `Config`는 로드조차 되지 않았다. `javap -c Lazy`로 `main`을 열어 보면 이유가 보인다.

```text
 8: getstatic     #7      // Field java/lang/System.out:Ljava/io/PrintStream;
11: ldc           #27     // String VERSION = 1
13: invokevirtual #17     // Method java/io/PrintStream.println:(Ljava/lang/String;)V
...
24: getstatic     #7      // Field java/lang/System.out:Ljava/io/PrintStream;
27: getstatic     #31     // Field Lazy$Config.loadedAt:I
```

`static final int VERSION = 1`은 컴파일 시점에 값이 정해지는 상수라서, javac가 `"VERSION = 1"`이라는 문자열 하나로 합쳐 버렸다. 실행 중에는 `Config`를 찾아갈 일이 없다. 반면 `loadedAt`은 `stamp()`를 실행해야 값이 나오므로 `getstatic`이 남았고, 이 명령이 처음 실행될 때 `Config`가 로딩, 링킹, 초기화를 차례로 거쳤다. "Config 초기화"가 `loadedAt = 42`보다 먼저 찍힌 것이 그 흔적이다.

이 동작 때문에 생기는 함정이 있다. 상수 값이 쓰는 쪽 클래스에 박히므로, 상수를 가진 클래스만 고쳐서 다시 컴파일하고 쓰는 쪽을 다시 컴파일하지 않으면 예전 값이 그대로 남는다.

## 인터프리터로 시작하고, 자주 도는 코드만 JIT가 기계어로 바꾼다

초기화까지 끝난 바이트코드는 실행 엔진이 돌린다. 처음에는 인터프리터가 명령을 하나씩 해석해 실행하고, 자주 호출되는 메서드나 오래 도는 반복문이 보이면 JIT 컴파일러가 그 부분을 기계어로 바꿔 둔다. 같은 계산을 다섯 번 반복하며 시간을 재 봤다.

```java
public class Hot {
    static int square(int x) {
        return x * x;
    }

    public static void main(String[] args) {
        long total = 0;
        for (int round = 1; round <= 5; round++) {
            long start = System.nanoTime();
            for (int i = 0; i < 2_000_000; i++) total += square(i);
            System.out.printf("round %d: %.2f ms%n", round, (System.nanoTime() - start) / 1e6);
        }
        System.out.println(total);
    }
}
```

기본 설정과, JIT를 끄고 인터프리터만 쓰는 `-Xint` 옵션으로 각각 실행했다. 내 컴퓨터에서 한 번 잰 값이라 절대값보다 흐름을 보면 된다.

| 회차 | 기본 (인터프리터 + JIT) | `-Xint` (인터프리터만) |
| --- | --- | --- |
| 1 | 2.99ms | 24.26ms |
| 2 | 3.08ms | 24.63ms |
| 3 | 1.55ms | 24.27ms |
| 4 | 0.58ms | 24.29ms |
| 5 | 0.58ms | 24.24ms |

인터프리터만 쓰면 다섯 번 모두 24ms 안팎으로 같다. 기본 설정은 첫 회차부터 여덟 배쯤 빠르고, 4회차부터는 0.58ms로 더 내려간다. `-XX:+PrintCompilation`으로 컴파일 로그를 보면 그 사이에 일어난 일을 알 수 있다.

```text
31   69       3       Hot::square (4 bytes)
31   70       4       Hot::square (4 bytes)
31   69       3       Hot::square (4 bytes)   made not entrant
32   71 %     3       Hot::main @ 17 (90 bytes)
32   73 %     4       Hot::main @ 17 (90 bytes)
```

세 번째 열이 컴파일 단계다. `square`는 먼저 3단계(C1 컴파일러, 실행 정보를 모으는 코드 포함)로 컴파일됐고, 곧바로 4단계(C2 컴파일러, 모은 정보로 최적화)로 다시 컴파일됐다. 3단계 버전은 `made not entrant`로 표시되며 더 이상 쓰이지 않는다. `%`가 붙은 줄은 `main` 안의 반복문을 실행 도중에 컴파일된 코드로 갈아 끼운 것(OSR)이다. `main`은 한 번만 호출되지만 반복문이 수백만 번 돌기 때문에, 메서드가 끝나기를 기다리지 않고 중간에 바꾼다.

## 정리

1. `javac`가 `.java`를 JVM 명령으로 된 `.class`로 컴파일한다. 컴파일 시점 상수는 이때 쓰는 쪽에 값으로 박힌다.
2. `java` 명령이 JVM을 띄우고, 클래스 로더가 main 클래스를 읽는다. 다른 클래스는 처음 쓰이는 순간에 읽는다.
3. 클래스는 로딩, 링킹, 초기화를 거쳐 쓸 수 있는 상태가 된다. 초기화는 static 필드 접근(컴파일 시점 상수는 제외)이나 static 메서드 호출처럼 실제로 필요할 때 일어난다.
4. 실행 엔진은 인터프리터로 시작하고, 자주 도는 코드는 JIT가 단계별로 기계어로 바꿔 빠르게 만든다.

## 참고한 문서

- 로딩, 링킹, 초기화의 순서: [JVM 명세 5.3](https://docs.oracle.com/javase/specs/jvms/se17/html/jvms-5.html#jvms-5.3), [JVM 명세 5.4](https://docs.oracle.com/javase/specs/jvms/se17/html/jvms-5.html#jvms-5.4), [JVM 명세 5.5](https://docs.oracle.com/javase/specs/jvms/se17/html/jvms-5.html#jvms-5.5)
- 클래스를 초기화하는 시점: [자바 언어 명세 12.4.1](https://docs.oracle.com/javase/specs/jls/se17/html/jls-12.html#jls-12.4.1)
- 상수를 고친 뒤 쓰는 쪽도 다시 컴파일해야 하는 이유: [자바 언어 명세 13.4.9](https://docs.oracle.com/javase/specs/jls/se17/html/jls-13.html#jls-13.4.9)
- `+`를 `invokedynamic`으로 컴파일하는 변화: [JEP 280](https://openjdk.org/jeps/280)
- 공유 아카이브(CDS)와 단계별 컴파일: [Class Data Sharing](https://docs.oracle.com/en/java/javase/17/vm/class-data-sharing.html), [HotSpot 성능 기능](https://docs.oracle.com/en/java/javase/17/vm/java-hotspot-virtual-machine-performance-enhancements.html)
