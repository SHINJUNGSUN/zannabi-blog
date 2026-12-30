---
title: '서버가 accept하지 않아도 연결될까: TCP 3-way handshake'
description: 'TCP 연결이 맺어지는 순간의 패킷을 직접 잡아 SYN, SYN+ACK, ACK에 담긴 번호를 확인했다. 서버 프로그램이 accept를 부르지 않을 때, 포트가 닫혀 있을 때, 대기 줄이 꽉 찼을 때 클라이언트가 겪는 일도 비교했다.'
pubDate: '2022-04-26'
category: '테크'
subcategory: 'Web'
tags: ['Web', 'TCP', 'Network']
image: '/posts/covers/web.webp'
alt: '옅은 하늘색 바탕에 파란 반투명 유리판과 원이 겹쳐 있는 추상 그림'
coverLabel: 'web'
coverTitle: 'TCP 3-way handshake'
draft: false
publishAt: '2026-12-31'
---

> TCP는 연결할 때 왜 세 번 주고받고, 그 연결은 누가 맺을까?

서버 프로그램은 `accept()`를 불러 연결을 받는다. `accept()`를 부르지 않는 서버에도 연결할 수 있는지, 리눅스에서 소켓을 열고 오가는 패킷을 잡아 봤다.

## 세 번 오가며 서로의 번호를 확인한다

클라이언트가 `connect()`를 부르자 패킷 세 개가 오갔다. `C`는 클라이언트, `S`는 서버다.

```text
             seq         ack
C→S SYN      3726588363
S→C SYN+ACK  956607555   3726588364
C→S ACK      3726588364  956607556
```

`seq`는 보내는 쪽이 데이터에 붙이는 번호이고, `ack`는 다음에 받을 번호다. 시작 번호는 0이 아니라 연결할 때마다 새로 정한다. 그래서 데이터를 보내기 전에 서로 시작 번호를 알려 줘야 한다. `ack`에는 상대의 번호에 1을 더한 값이 들어 있다. SYN도 번호 하나를 차지하기 때문이다.

![TCP 3-way handshake 순서. 클라이언트가 자기 번호 100을 담아 SYN을 보낸다. 서버는 101을 기다린다는 확인과 자기 번호 500을 담아 SYN+ACK를 보낸다. 클라이언트가 501을 기다린다는 ACK를 보내면 양쪽이 연결된다.](/posts/tcp-3way-handshake/handshake.webp)

두 번으로 끝내면 서버는 자기 번호가 클라이언트에게 닿았는지 알 수 없다. 세 번째 ACK를 받아야 양쪽 모두 상대가 자기 번호를 받았다는 것을 안다.

예전에 보낸 SYN이 네트워크를 떠돌다 늦게 도착할 때도 세 번째 단계가 필요하다. 서버가 SYN+ACK를 보내도 클라이언트는 연결하려던 적이 없으니 ACK 대신 RST로 끊는다. 두 번 만에 연결된다면 서버는 쓰지도 않을 연결을 열어 두게 된다.

## 연결은 프로그램이 아니라 커널이 맺는다

위 실험의 서버는 `listen()`까지만 부르고 `accept()`를 부르지 않았다. 그런데도 연결됐다. 이때 서버 쪽 소켓의 상태를 봤다.

```text
connect() 성공
서버 소켓: ESTABLISHED, 0바이트 받음

클라이언트가 "hello" 전송
서버 소켓: ESTABLISHED, 5바이트 받음

이제 accept() → recv() = "hello"
```

핸드셰이크는 서버의 커널이 처리한다. 커널은 완성된 연결을 대기 줄(accept queue)에 넣어 두고, 프로그램은 `accept()`로 하나씩 꺼내 간다. 꺼내기 전에 도착한 데이터도 커널이 받아 둔다.

그래서 서버 프로그램이 멈춰 있어도 커널이 살아 있으면 연결된다. 포트가 열렸는지만 보는 헬스 체크는 이런 서버를 정상으로 판단할 수 있다.

## 닫힌 포트는 바로 거절한다

아무도 듣지 않는 포트에 연결해 봤다.

```text
C→S  SYN
S→C  RST+ACK   (0.03ms 뒤)

Connection refused
```

커널이 RST로 바로 거절해서 클라이언트도 금방 안다. `Connection refused`가 나왔다면 상대 서버까지는 닿았고, 그 포트를 여는 프로그램이 없는 경우가 많다. 방화벽이 RST를 대신 보내는 경우도 있다.

## 대기 줄이 꽉 차면 대답이 없다

대기 줄의 길이는 `listen()`에 적는 `backlog`로 정한다. 2로 두고 `accept()` 없이 연결을 계속 만들었다. 리눅스는 적은 값보다 하나 많은 3개까지 받았고, 4번째 연결은 응답을 받지 못했다. 이때 패킷은 이렇게 오갔다.

```text
 0.0초  C→S  SYN
 1.0초  C→S  SYN
 3.0초  C→S  SYN
 5.0초  서버가 accept()로 하나를 꺼냄
 7.3초  C→S  SYN
 7.3초  S→C  SYN+ACK
 7.3초  C→S  ACK
```

줄이 꽉 차면 리눅스는 SYN을 버리고 아무 대답도 하지 않는다. 클라이언트는 패킷이 사라졌다고 보고 다시 보내는데, 기다리는 시간이 1초, 2초, 4초로 두 배씩 늘어난다. 5초에 자리가 났지만 다음 SYN을 보내는 7.3초에야 연결됐다.

끝까지 자리를 비우지 않으면 SYN을 6번 더 보내고 130초 만에 `Connection timed out`이 났다. 재시도 횟수와 간격은 커널 버전과 설정에 따라 다르다.

서버가 바쁠 때 어떤 요청만 1초나 3초쯤 더 걸린다면 SYN을 다시 보내고 있는지 의심해 볼 수 있다. 리눅스에서는 `netstat -s`의 `listen queue` 항목에 줄이 넘친 횟수가 쌓인다.

톰캣의 `acceptCount`가 이 `backlog`다. 톰캣이 연결을 받지 못할 때 줄이 어떻게 차는지는 [톰캣 스레드 모델 글](/blog/tomcat-thread-model)에서 확인했다.

## 연결 시간 초과를 정해야 하는 이유

클라이언트가 시간을 정하지 않으면 이 실험처럼 2분 넘게 기다릴 수 있다. 그동안 요청을 보낸 스레드도 묶인다. 자바의 `HttpURLConnection`은 연결 시간 초과의 기본값이 0이라 운영체제가 포기할 때까지 기다린다.

```java
// 연결을 맺을 때까지
connection.setConnectTimeout(3_000);
// 연결한 뒤 데이터를 기다릴 때까지
connection.setReadTimeout(5_000);
```

대기 줄이 꽉 찬 서버는 연결 시간 초과로 걸러진다. 연결은 됐지만 프로그램이 멈춘 서버는 읽기 시간 초과가 있어야 빠져나온다.

## 정리

| 서버의 상태 | 클라이언트가 받는 것 | 결과 |
| --- | --- | --- |
| 정상 | SYN+ACK | 연결 |
| 프로그램이 멈춤 | SYN+ACK | 연결되지만 응답 없음 |
| 닫힌 포트 | RST | 바로 거절 |
| 대기 줄이 꽉 참 | 없음 | 재시도하다 시간 초과 |

1. 세 번 주고받아야 양쪽 모두 자기 시작 번호가 상대에게 닿았다는 것을 안다.
2. 연결은 커널이 맺는다. 서버 프로그램이 `accept()`를 부르지 않아도 대기 줄에 자리가 있으면 연결된다.
3. 거절은 바로 알 수 있지만, 대답이 없으면 오래 기다린다. 연결 시간 초과와 읽기 시간 초과를 모두 정해 둔다.

## 참고한 문서

- 세 번 주고받는 이유와 늦게 도착한 SYN: [RFC 793 3.4](https://www.rfc-editor.org/rfc/rfc793.html#section-3.4)
- `backlog`가 완성된 연결의 줄 길이라는 설명: [`listen(2)`](https://man7.org/linux/man-pages/man2/listen.2.html)
- SYN 재시도 횟수와 줄이 넘쳤을 때의 동작: [`tcp(7)`](https://man7.org/linux/man-pages/man7/tcp.7.html)
- 재시도 간격이 1초에서 두 배씩 느는 규칙: [RFC 6298](https://www.rfc-editor.org/rfc/rfc6298.html#section-5)
- 시간 초과 0이 무한 대기라는 설명: [`URLConnection` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/net/URLConnection.html)
