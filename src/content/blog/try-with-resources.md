---
title: 'try-with-resources는 무엇을 대신해 줄까: 닫지 않은 파일과 사라진 예외'
description: 'BufferedWriter를 닫지 않으면 1만 줄 가운데 마지막 779줄이 파일에 남지 않았다. try-finally로 닫으면 close에서 난 예외가 본래 예외를 덮어 버린다. try-with-resources가 이 둘을 어떻게 막는지 JDK 17에서 출력과 바이트코드로 확인했다.'
pubDate: '2022-02-01'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'Exception']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'try-with-resources'
draft: false
publishAt: '2026-12-25'
---

> try-with-resources는 왜 써야 할까?

"자원을 자동으로 닫아 준다"는 답은 금방 나온다. 그런데 닫지 않으면 정확히 무엇을 잃는지, `try-finally`로 직접 닫는 것과는 무엇이 다른지는 막연하다. [지난 글](/blog/checked-unchecked-exception)에서 예외를 다룬 김에 JDK 17에서 직접 확인했다.

## 닫지 않으면 마지막 데이터가 남지 않는다

`BufferedWriter`로 주문 데이터를 n줄 쓰는 프로그램을 두 가지로 돌렸다. 하나는 `close()`를 부르지 않고 끝나고, 하나는 try-with-resources로 쓴다. 프로그램이 끝난 뒤 파일 크기를 확인했다.

```java
// 닫지 않음
BufferedWriter w = Files.newBufferedWriter(p);
for (int i = 0; i < lines; i++) w.write("order-" + i + ",10000\n");

// try-with-resources
try (BufferedWriter w = Files.newBufferedWriter(p)) {
    for (int i = 0; i < lines; i++) w.write("order-" + i + ",10000\n");
}
```

| 줄 수 | 써야 할 크기 | 닫지 않음 | try-with-resources |
| --- | --- | --- | --- |
| 100 | 1,490바이트 | 0바이트 | 1,490바이트 |
| 1,000 | 15,890바이트 | 0바이트 | 15,890바이트 |
| 10,000 | 168,890바이트 | 155,648바이트 | 168,890바이트 |

닫지 않은 쪽은 100줄과 1,000줄이 통째로 사라졌다. 1만 줄일 때는 일부만 남았는데, 파일 끝은 이렇게 잘려 있었다.

```text
order-9219,10000
order-9220,10000
o
```

155,648은 8,192의 정확히 19배다. `BufferedWriter`는 쓴 내용을 메모리 버퍼에 모아 두었다가 버퍼가 차면 그만큼만 파일로 내보낸다. 마지막에 버퍼에 남은 내용은 `close()`(또는 `flush()`)가 불려야 나간다. 그래서 버퍼를 한 번도 채우지 못한 1,000줄까지는 아무것도 남지 않았고, 1만 줄은 줄 중간에서 잘린 채 779줄이 사라졌다. 프로그램이 오류 없이 끝났는데도 그랬다.

파일 핸들이나 DB 연결도 같다. 닫지 않으면 운영체제나 커넥션 풀의 자원이 반납되지 않는다. 예외가 나서 `close()`까지 가지 못하는 경로도 막아야 하니, 예전에는 `finally`에서 닫았다.

## try-finally로 닫으면 진짜 원인이 덮인다

DB 연결을 흉내 낸 클래스를 만들었다. 쿼리도 실패하고, 연결이 끊겨 닫기도 실패하는 상황이다.

```java
static class Conn implements AutoCloseable {
    void query() { throw new IllegalStateException("쿼리 실패: 테이블 없음"); }
    public void close() { throw new IllegalStateException("닫기 실패: 연결 끊김"); }
}

// try-finally
Conn c = new Conn();
try {
    c.query();
} finally {
    c.close();
}

// try-with-resources
try (Conn c = new Conn()) {
    c.query();
}
```

```text
[try-finally]
java.lang.IllegalStateException: 닫기 실패: 연결 끊김
	at Mask$Conn.close(Mask.java:4)
	at Mask.oldStyle(Mask.java:12)
	at Mask.main(Mask.java:23)
[try-with-resources]
java.lang.IllegalStateException: 쿼리 실패: 테이블 없음
	at Mask$Conn.query(Mask.java:3)
	at Mask.withResources(Mask.java:18)
	at Mask.main(Mask.java:24)
	Suppressed: java.lang.IllegalStateException: 닫기 실패: 연결 끊김
		at Mask$Conn.close(Mask.java:4)
		at Mask.withResources(Mask.java:17)
		... 1 more
```

`try-finally` 쪽 로그에는 "테이블 없음"이 어디에도 없다. `finally`에서 새 예외가 나면 `try`에서 나던 예외는 버려진다. 장애를 조사하는 사람은 연결 문제만 보고 엉뚱한 곳을 뒤지게 된다.

try-with-resources는 본래 예외를 그대로 던지고, 닫다가 난 예외는 `Suppressed:`로 붙여 둔다. 두 가지 모두 로그에 남는다.

![try-finally와 try-with-resources에서 예외가 전달되는 흐름 비교. try-finally는 본문의 쿼리 실패 예외가 close의 닫기 실패 예외로 바뀌어 밖으로 나간다. try-with-resources는 쿼리 실패 예외가 그대로 나가고 닫기 실패 예외는 Suppressed로 붙는다.](/posts/try-with-resources/flow.webp)

## javac가 대신 써 주는 코드

try-with-resources는 javac가 코드를 풀어 써 주는 문법이다. JVM에는 이를 위한 명령이 따로 없다. `withResources()`의 바이트코드에서 호출만 추리면 다음과 같다.

```text
 4: invokespecial  Mask$Conn."<init>"
 9: invokevirtual  Mask$Conn.query
13: invokevirtual  Mask$Conn.close
21: invokevirtual  Mask$Conn.close
30: invokevirtual  java/lang/Throwable.addSuppressed
34: athrow
```

`close`가 두 번 나온다. 13번은 본문이 정상으로 끝났을 때, 21번은 예외가 났을 때 부른다. 예외 경로에서는 `close`에서 난 예외를 잡아 본래 예외의 `addSuppressed`로 붙인 뒤(30번) 본래 예외를 다시 던진다(34번). 손으로 쓰면 `try`, `catch`, `finally`가 두세 겹 겹치는 코드다.

## 여러 자원은 거꾸로 닫히고, catch보다 먼저 닫힌다

자원 두 개를 열고 본문에서 예외를 던졌다.

```java
try (Res a = new Res("A"); Res b = new Res("B")) {
    System.out.println("본문에서 예외");
    throw new IllegalStateException("본문 실패");
} catch (IllegalStateException e) {
    System.out.println("catch: " + e.getMessage());
} finally {
    System.out.println("finally");
}
```

```text
열기: A
열기: B
본문에서 예외
닫기: B
닫기: A
catch: 본문 실패
finally
```

나중에 연 B부터 닫힌다. B가 A에 기대는 경우(A가 연결이고 B가 그 연결로 만든 문장)를 생각하면 이 순서가 맞다. 그리고 `catch`가 실행될 때는 두 자원이 이미 닫혀 있다. `catch`에서 자원을 다시 쓰려고 하면 닫힌 객체를 쓰게 되니, 정리 작업은 `catch`가 아니라 자원을 닫는 쪽에 둔다.

## 정리

| 확인한 것 | 결과 |
| --- | --- |
| `BufferedWriter`를 닫지 않으면 | 1,000줄까지는 0바이트, 1만 줄은 779줄이 사라졌다 |
| `try-finally`에서 `close`도 실패하면 | 본래 예외가 사라지고 닫기 예외만 남는다 |
| try-with-resources에서 같은 상황 | 본래 예외가 나가고 닫기 예외는 `Suppressed`로 붙는다 |
| 자원이 여러 개면 | 연 순서의 반대로 닫히고, `catch`보다 먼저 닫힌다 |

1. `AutoCloseable`을 구현한 자원은 try-with-resources로 연다. 닫는 코드를 빠뜨릴 일이 없고, 예외가 나도 자원이 닫힌다.
2. `try-finally`로 직접 닫으면 `close`의 예외가 본래 예외를 덮는다. 로그에서 진짜 원인을 잃는다.
3. 이 모든 것은 javac가 풀어 써 준 코드라서, 바이트코드에서 `close` 호출과 `addSuppressed`를 직접 확인할 수 있다.

## 참고한 문서

- 닫는 순서와 `addSuppressed`로 풀어 쓴 코드: [자바 언어 명세 14.20.3](https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.20.3)
- `finally`의 예외가 앞의 예외를 덮는 규칙: [자바 언어 명세 14.20.2](https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.20.2)
- 닫을 때 버퍼를 비운다는 설명: [`BufferedWriter` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/BufferedWriter.html)
