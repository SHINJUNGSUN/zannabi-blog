---
title: 'String은 왜 불변일까: 리터럴 하나를 바꾸면 생기는 일'
description: 'String 리터럴은 상수 풀에서 여러 곳이 같은 객체를 나눠 쓴다. 리플렉션으로 억지로 한 글자를 바꾸자 다른 메서드의 "hello"까지 "jello"가 됐다. 불변이라 해시값을 한 번만 계산하는 효과와, 이어 붙일 때 치르는 비용도 JDK 17에서 쟀다.'
pubDate: '2022-01-04'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'String']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'String 불변'
draft: false
publishAt: '2026-12-23'
---

> String은 왜 불변으로 설계됐을까?

String이 불변이라는 것은 자바를 배우면 일찍 듣는다. 이유로는 보통 보안, 스레드 안전, 캐싱을 든다. 단어만 외워서는 무엇이 어떻게 좋은지 설명하기 어렵다. JDK 17에서 불변이 아니었다면 무슨 일이 생기는지 직접 만들어 보고, 불변이라 얻는 것과 잃는 것을 쟀다.

## 바꾸는 메서드는 새 문자열을 돌려준다

```java
String s = "hello";
String upper = s.toUpperCase();
String added = s.concat(" world");
```

```text
s = hello, upper = HELLO, added = hello world
s == s.toUpperCase()? false
s == s.replace('x','y')? true
s == s.trim()? true
```

`toUpperCase`와 `concat`을 불러도 `s`는 그대로 `hello`다. 결과는 새 객체로 나온다. 반대로 바꿀 것이 없는 `replace('x','y')`와 `trim()`은 새 객체를 만들지 않고 `s`를 그대로 돌려줬다. 원본이 바뀔 일이 없으니 같은 객체를 돌려줘도 안전하다.

## 리터럴은 상수 풀에서 나눠 쓴다

같은 내용의 문자열이 같은 객체인지 `==`로 확인했다.

```java
String a = "ab";
String b = "ab";
String c = new String("ab");
String half = "a";
String d = half + "b";
String e = "a" + "b";
```

```text
리터럴끼리 a == b: true
new String: a == c: false, equals: true
실행 중 연결: a == half + "b": false
컴파일 시점 연결: a == "a" + "b": true
intern: a == d.intern(): true
```

소스에 적은 리터럴은 JVM의 문자열 상수 풀에 한 번만 만들어지고, 같은 리터럴을 쓰는 곳은 모두 그 객체를 가리킨다. `"a" + "b"`는 [자바 실행 글](/blog/java-program-execution)에서 본 상수처럼 javac가 `"ab"`로 합쳐 두므로 역시 풀의 객체다. `new String`이나 실행 중에 이어 붙인 결과는 힙에 새로 생긴다. `intern()`을 부르면 풀에서 같은 내용의 객체를 찾아 돌려준다.

![문자열 상수 풀 그림. 변수 a, b와 컴파일 시점에 합쳐진 e는 상수 풀의 "ab" 객체 하나를 함께 가리킨다. new String으로 만든 c와 실행 중에 이어 붙인 d는 힙에 따로 생긴 "ab" 객체를 가리키고, d.intern()은 풀의 객체를 돌려준다.](/posts/string-immutable/pool.webp)

## 나눠 쓰는 객체가 바뀌면

이렇게 여러 곳이 한 객체를 나눠 쓰는 구조는 그 객체가 절대 바뀌지 않는다는 전제 위에 서 있다. 정말 바뀌면 어떻게 되는지 확인하려고, String 안의 `byte[] value` 필드를 리플렉션으로 열어 봤다.

```java
Field value = String.class.getDeclaredField("value");
value.setAccessible(true);
```

```text
InaccessibleObjectException: Unable to make field private final byte[] java.lang.String.value accessible: module java.base does not "opens java.lang" to unnamed module
```

JDK 17은 여기서 막는다. JDK 16부터는 JDK 내부를 모듈 단위로 막아 두어 `private` 필드를 리플렉션으로 열 수 없다. 실행 옵션 `--add-opens java.base/java.lang=ALL-UNNAMED`로 이 보호를 일부러 풀고 첫 글자를 바꿨다.

```java
static String greet() { return "hello"; }

String s = "hello";
byte[] bytes = (byte[]) value.get(s);
bytes[0] = 'j';
```

```text
s = jello
다른 메서드의 "hello" 리터럴 = jello
"hello".equals("jello") = true
```

`s` 하나만 고쳤는데 `greet()`가 돌려주는 `"hello"`도 `jello`가 됐다. 둘 다 풀의 같은 객체였기 때문이다. 소스에 `"hello"`라고 적힌 모든 자리가 함께 바뀌고, `"hello".equals("jello")`가 `true`가 된다. 파일 경로나 DB 접속 주소, 권한 이름처럼 문자열로 넘기는 값이 검사한 뒤에 바뀔 수 있다면 검사 자체가 의미를 잃는다. 불변의 이유로 흔히 드는 보안과 스레드 안전이 막는 것이 이런 일이다. 한 번 확인한 값은 누가 들고 있든 그대로라서, 복사하거나 잠그지 않고도 마음 놓고 나눠 쓴다.

## 바뀌지 않으니 해시값을 한 번만 계산한다

String은 `hashCode()` 결과를 객체 안의 필드에 저장해 두고 다시 쓴다. 내용이 바뀌지 않으니 처음 계산한 값이 계속 맞다. 5,000만 글자 문자열로 확인했다.

```text
같은 String hashCode 1번째: 30.285ms
같은 String hashCode 2번째: 0.001ms
같은 String hashCode 3번째: 0.001ms
내용이 같은 새 String hashCode 1번째: 28.860ms
내용이 같은 새 String hashCode 2번째: 28.719ms
내용이 같은 새 String hashCode 3번째: 29.033ms
```

같은 객체는 두 번째부터 계산 없이 바로 돌려줬다. 내용이 같아도 `StringBuilder`로 새로 만든 문자열 세 개는 각각 처음부터 다시 계산했다. 저장해 둔 값은 객체마다 따로 있기 때문이다. 처음에는 `new String(big)`으로 사본을 만들어 쟀는데 세 개 모두 0.003ms 아래로 나왔다. `String(String)` 생성자가 원본에 저장된 해시값까지 함께 복사하기 때문이다.

String이 `HashMap`의 키로 많이 쓰여도 문제가 없는 이유가 여기 있다. 키의 해시값을 매번 다시 계산하지 않고, [equals·hashCode 글](/blog/equals-hashcode)에서 본 것처럼 넣은 뒤에 키가 바뀌어 찾을 수 없게 되는 일도 없다.

## 대가: 이어 붙일 때마다 새 문자열이 생긴다

불변이라 생기는 비용도 있다. 반복문에서 `+=`로 문자열을 늘리면 매번 지금까지의 내용을 복사한 새 객체를 만든다. `StringBuilder`는 안에 있는 배열 하나에 이어 쓴다. 한 글자씩 n번 붙이는 시간을 세 번씩 쟀다.

| n | `+=` | `StringBuilder` |
| --- | --- | --- |
| 20,000 | 14~47ms | 0~1ms |
| 100,000 | 370~494ms | 0~2ms |

`+=`는 n이 5배일 때 시간이 약 8~26배 늘었다. 붙일 때마다 그때까지 쌓인 길이만큼 복사하니 전체 복사량이 n의 제곱에 가깝다. Java 9부터 `+`는 `invokedynamic`으로 컴파일되어 한 문장 안의 여러 `+`는 결과 문자열 하나로 한 번에 만들지만, 반복문을 돌 때마다 새 String을 만드는 것은 그대로다. 반복문에서 문자열을 쌓을 때는 `StringBuilder`를 쓴다.

## 정리

| 확인한 것 | 결과 |
| --- | --- |
| 바꾸는 메서드 | 원본은 그대로, 바뀐 결과는 새 객체 |
| 리터럴 | 상수 풀의 객체 하나를 여러 곳이 나눠 쓴다 |
| 억지로 바꾸면 | 같은 리터럴을 쓴 다른 메서드의 값까지 바뀐다 |
| `hashCode` | 처음 30ms, 그다음부터 0.001ms |
| 반복문 `+=` | 10만 번에 0.4초 안팎, `StringBuilder`는 2ms 이하 |

1. String이 불변이라 같은 내용을 한 객체로 나눠 쓸 수 있다. 상수 풀은 이 전제 위에서 동작한다.
2. 보안과 스레드 안전은 한 번 확인한 값이 바뀌지 않는다는 데서 나온다. JDK 17은 리플렉션으로 내부를 여는 길도 기본으로 막는다.
3. 불변의 비용은 바꿀 때마다 새 객체가 생기는 것이다. 반복해서 이어 붙일 때는 `StringBuilder`를 쓴다.

## 참고한 문서

- 만든 뒤에는 바뀌지 않는다는 약속: [`String` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/String.html)
- 같은 리터럴이 같은 객체인 이유: [자바 언어 명세 3.10.5](https://docs.oracle.com/javase/specs/jls/se17/html/jls-3.html#jls-3.10.5)
- 해시값을 저장하고 복사하는 코드: [`String` 소스](https://github.com/openjdk/jdk/blob/jdk-17-ga/src/java.base/share/classes/java/lang/String.java)
- JDK 내부를 기본으로 막은 변화: [JEP 396](https://openjdk.org/jeps/396)
- `+`를 `invokedynamic`으로 컴파일하는 변화: [JEP 280](https://openjdk.org/jeps/280)
