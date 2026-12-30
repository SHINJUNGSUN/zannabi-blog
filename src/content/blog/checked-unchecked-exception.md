---
title: 'Checked 예외와 Unchecked 예외는 어디서 갈릴까: 컴파일러만 아는 구분'
description: 'Checked 예외를 처리하라고 강제하는 것은 javac뿐이고, JVM은 둘을 구분하지 않는다. 선언 없이 IOException을 던져 보고, 예외를 감쌀 때 원인을 넘기는지에 따라 로그가 어떻게 달라지는지, 예외 한 번의 비용이 어디서 나오는지 JDK 17에서 쟀다.'
pubDate: '2022-01-18'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'Exception']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'Checked · Unchecked'
draft: false
publishAt: '2026-12-24'
---

> Checked 예외와 Unchecked 예외는 무엇이 다를까?

"Checked는 처리를 강제하고 Unchecked는 강제하지 않는다"까지는 쉽게 나온다. 그런데 누가 강제하는지, 실행 중에도 둘이 다르게 취급되는지는 잘 따져 보지 않는다. JDK 17에서 컴파일과 실행을 나눠 확인했다.

## 어느 쪽인지는 클래스 계층으로 정해진다

![자바 예외 계층. 맨 위 Throwable 아래에 Error와 Exception이 있고, Exception 아래에 RuntimeException이 있다. Error와 RuntimeException 및 그 하위 클래스가 Unchecked, 나머지 Exception 하위 클래스가 Checked다.](/posts/checked-unchecked-exception/hierarchy.webp)

`Throwable`을 상속한 클래스 가운데 `RuntimeException`과 `Error` 쪽이 Unchecked, 나머지 `Exception` 하위 클래스가 Checked다. `IOException`, `SQLException`이 Checked이고 `NullPointerException`, `IllegalArgumentException`이 Unchecked다. 예외 클래스를 만들 때 무엇을 상속하느냐로 정해진다.

## 처리를 강제하는 것은 javac다

`Files.readString`은 `IOException`을 던진다고 선언돼 있다. 이 메서드를 잡지도 선언하지도 않고 부르는 코드를 컴파일했다.

```java
static String read(String path) {
    return Files.readString(Path.of(path));
}

static List<String> readAll(List<String> paths) {
    return paths.stream().map(p -> Files.readString(Path.of(p))).toList();
}
```

```text
NoCatch.java:7: error: unreported exception IOException; must be caught or declared to be thrown
NoCatch.java:11: error: unreported exception IOException; must be caught or declared to be thrown
2 errors
```

두 곳 모두 컴파일되지 않았다. 두 번째는 람다 안이다. `map`이 받는 `Function.apply`는 Checked 예외를 선언하지 않으므로, 람다 안에서 던지는 Checked 예외는 람다 안에서 처리해야 한다. 스트림에서 파일을 읽다 보면 이 제약 때문에 `try-catch`로 감싸 `UncheckedIOException`으로 바꾸는 코드를 자주 쓰게 된다.

## JVM은 둘을 구분하지 않는다

컴파일만 통과하면 실행 중에도 Checked 예외는 선언된 곳에서만 나올까. 제네릭의 타입 소거를 이용해 `throws` 선언 없이 `IOException`을 던지는 코드를 만들었다.

```java
@SuppressWarnings("unchecked")
static <T extends Throwable> void sneakyThrow(Throwable t) throws T {
    throw (T) t;
}

static void noDeclaration() {
    Sneaky.<RuntimeException>sneakyThrow(new IOException("파일이 없다"));
}
```

`noDeclaration()`을 호출하는 쪽에서 컴파일러는 `T`를 `RuntimeException`으로 보고 넘어간다. 실행 결과는 다음과 같다.

```text
잡힌 예외: java.io.IOException, RuntimeException인가? false
```

`throws IOException`이 어디에도 없는 메서드에서 진짜 `IOException`이 나왔다. 바이트코드에도 Checked 여부를 따지는 명령은 없다. `throw`는 `athrow` 하나이고, 메서드에 붙은 `Exceptions:` 속성은 javac가 확인하려고 남겨 둔 기록일 뿐 JVM이 실행 중에 검사하지 않는다. Lombok의 `@SneakyThrows`도 이 성질을 이용한다. Checked와 Unchecked의 구분은 컴파일 시점의 약속이다.

그래서 "이 메서드는 `IOException`을 선언하지 않았으니 안 던진다"고 믿을 수 있는 근거는 컴파일러뿐이다. 다른 언어로 컴파일된 라이브러리(코틀린은 Checked 예외가 없다)나 이런 우회를 쓴 코드에서는 선언되지 않은 Checked 예외가 올라올 수 있다.

## 감쌀 때 원인을 넘기지 않으면 로그에서 사라진다

Checked 예외를 그대로 위로 올리기 싫을 때는 보통 의미 있는 Unchecked 예외로 감싼다. 이때 원인 예외를 생성자에 넘기느냐에 따라 로그가 달라진다.

```java
try { readFile(); } catch (IOException e) { throw new OrderException("주문 불러오기 실패"); }
try { readFile(); } catch (IOException e) { throw new OrderException("주문 불러오기 실패", e); }
```

```text
[원인 없이 감쌈]
Cause$OrderException: 주문 불러오기 실패
	at Cause.lose(Cause.java:12)
	at Cause.main(Cause.java:19)
[원인을 넘겨 감쌈]
Cause$OrderException: 주문 불러오기 실패
	at Cause.keep(Cause.java:15)
	at Cause.main(Cause.java:20)
Caused by: java.io.IOException: orders.csv 읽기 실패
	at Cause.readFile(Cause.java:9)
	... 2 more
```

원인을 넘기지 않은 쪽은 어떤 파일을 왜 못 읽었는지가 로그에 남지 않는다. 장애가 났을 때 가장 필요한 정보가 `Caused by` 아래에 있다. 감쌀 때는 `cause`를 꼭 넘긴다.

## 예외 한 번의 비용은 스택 추적에서 나온다

예외가 비싸다는 말도 자주 듣는다. 어디서 비용이 나오는지 보려고, 메서드를 정해진 깊이만큼 재귀로 들어간 뒤 예외를 던지고 바로 잡는 일을 100만 번 반복했다. 예외는 세 가지로 만들었다.

- **스택 기록**: 평범하게 `new`로 만든 예외. 생성될 때 호출 스택을 기록한다.
- **스택 생략**: `RuntimeException(message, cause, false, false)` 생성자로 스택 기록을 끈 예외
- **미리 만든 객체**: 스택을 기록하지 않은 예외 하나를 만들어 두고 계속 던진다

비교용으로 예외 대신 반환값을 돌려주는 경우도 쟀다. 세 번 돌린 결과다.

| 호출 깊이 | 스택 기록 | 스택 생략 | 미리 만든 객체 | 반환값 |
| --- | --- | --- | --- | --- |
| 0 | 265~315ms | 21~22ms | 0~3ms | 0~1ms |
| 100 | 2,413~2,478ms | 90~134ms | 51~112ms | 72~155ms |

깊이 100에서는 재귀 호출 자체에 70~155ms가 든다. 미리 만든 객체를 던지는 경우는 두 깊이 모두 반환값과 비슷했고, 스택 기록만 끄고 매번 새로 만든 예외도 깊이 0에서 100만 번에 20ms 남짓이었다. 비용은 거의 다 스택 기록에서 나왔다. 스택을 기록하는 예외는 깊이 0에서도 한 번에 약 0.3µs였고, 호출 스택이 100단 깊어지자 약 2.4µs로 늘었다. 스택이 깊을수록 기록할 프레임이 많아진다.

웹 요청처럼 프레임워크를 여러 겹 거치는 코드는 호출 스택이 깊다. 그런 곳에서 예외를 정상 흐름처럼 자주 던지면 이 비용이 쌓인다. 반대로 정말 예외적인 상황에서 가끔 던지는 정도라면 신경 쓸 크기는 아니다. 스택 기록을 끄는 생성자는 로그에서 위치를 잃으니, 비용 때문에 쓰더라도 위치가 필요 없는 예외에만 쓴다.

## 정리

| 확인한 것 | 결과 |
| --- | --- |
| Checked 예외를 처리하지 않으면 | javac가 컴파일을 막는다. 람다 안도 같다 |
| 선언 없이 Checked 예외를 던지면 | JVM은 그대로 실행한다. 구분은 컴파일 시점에만 있다 |
| 감쌀 때 원인을 빠뜨리면 | 로그에서 `Caused by`가 사라진다 |
| 예외 비용 | 대부분 스택 기록. 깊이 100에서 한 번에 약 2.4µs |

1. Checked와 Unchecked는 `RuntimeException`·`Error`를 상속하느냐로 갈리고, 차이는 javac가 처리를 강제하느냐뿐이다.
2. 『이펙티브 자바』는 호출하는 쪽이 복구할 수 있는 상황에 Checked, 프로그래밍 오류에 Unchecked를 쓰라고 권한다. 어느 쪽이든 감쌀 때는 원인을 넘긴다.
3. 예외의 비용은 스택 기록이고, 호출 스택이 깊을수록 커진다. 자주 일어나는 분기는 예외 대신 반환값으로 처리하는 편이 낫다.

## 참고한 문서

- Checked와 Unchecked의 정의: [자바 언어 명세 11.1.1](https://docs.oracle.com/javase/specs/jls/se17/html/jls-11.html#jls-11.1.1)
- 컴파일할 때 처리 여부를 검사한다는 규칙: [자바 언어 명세 11.2](https://docs.oracle.com/javase/specs/jls/se17/html/jls-11.html#jls-11.2)
- JVM은 `throws` 선언을 강제하지 않는다는 설명: [JVM 명세 4.7.5](https://docs.oracle.com/javase/specs/jvms/se17/html/jvms-4.html#jvms-4.7.5)
- 스택 기록을 끄는 생성자: [`Throwable` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Throwable.html)
- 선언 없이 던지는 다른 예: [Lombok `@SneakyThrows`](https://projectlombok.org/features/SneakyThrows), [코틀린의 예외](https://kotlinlang.org/docs/exceptions.html)
