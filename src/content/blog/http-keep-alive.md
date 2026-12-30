---
title: '연결을 재사용하면 언제나 이득일까: HTTP Keep-Alive'
description: 'HTTP 연결을 재사용할 때 줄어드는 시간을 재고, 톰캣 9가 연결을 끊는 조건을 확인했다. 쉬는 연결이 자리를 모두 차지했을 때와 서버가 끊는 순간에 요청을 보냈을 때 생기는 일도 재현했다.'
pubDate: '2022-05-10'
category: '테크'
subcategory: 'Web'
tags: ['Web', 'HTTP', 'Tomcat']
image: '/posts/covers/web.webp'
alt: '옅은 하늘색 바탕에 파란 반투명 유리판과 원이 겹쳐 있는 추상 그림'
coverLabel: 'web'
coverTitle: 'HTTP Keep-Alive'
draft: false
publishAt: '2027-01-01'
---

> Keep-Alive는 무엇을 줄여 주고, 연결은 얼마나 오래 유지하는 게 좋을까?

HTTP Keep-Alive는 응답을 받은 뒤에도 TCP 연결을 끊지 않고 다음 요청에 다시 쓰는 방식이다. 얼마나 빨라지는지 재고, 톰캣 9.0.54에서 연결이 언제 끊기는지 확인했다.

## 두 번째 요청부터 연결 과정이 빠진다

공개된 HTTPS 사이트에서 같은 이미지를 `curl`로 여러 번 받았다. 한 번은 요청마다 새로 연결했고, 한 번은 연결 하나를 계속 썼다.

| | 연결 준비(ms) | 전체(ms) |
| --- | --- | --- |
| 새 연결 | 40 | 54 |
| 재사용 | 0 | 9 |

새 연결은 27번, 재사용은 18번 잰 중앙값이다. 연결 준비에는 도메인 조회와 [TCP 3-way handshake](/blog/tcp-3way-handshake), TLS 협상이 들어간다. 이 요청은 전체 시간의 대부분을 연결하는 데 썼다. 서버가 멀면 한 번 오가는 시간이 길어져 차이도 커진다.

끊은 연결도 바로 사라지지 않는다. 먼저 끊은 쪽의 운영체제는 늦게 도착할 패킷에 대비해 연결을 `TIME_WAIT` 상태로 잠시 남겨 둔다. 로컬 톰캣에 요청 1,000개를 차례로 보내고 이 연결을 셌다.

- 요청마다 끊기: 1,000개
- 재사용: 10개

## HTTP/1.1은 말하지 않아도 유지한다

`Connection` 헤더를 바꿔 가며 응답 뒤에 연결이 남는지 봤다.

| 요청 헤더 | HTTP/1.0 | HTTP/1.1 |
| --- | --- | --- |
| 없음 | 끊음 | 유지 |
| keep-alive | 유지 | 유지 |
| close | 끊음 | 끊음 |

HTTP/1.1에서는 유지가 기본이라 `Connection: keep-alive`를 보내지 않아도 된다. 끊고 싶을 때 `close`를 보낸다.

이름이 비슷한 TCP keepalive는 다른 기능이다. TCP keepalive는 상대가 살아 있는지 확인하려고 빈 패킷을 보낸다.

## 톰캣이 연결을 끊는 세 가지 경우

**오래 쉬었을 때.** 내장 톰캣에 요청을 하나 보내고 기다리자 약 60초 뒤 연결이 끊겼다. `keepAliveTimeout`을 정하지 않으면 `connectionTimeout`을 따르고, 내장 톰캣의 기본값이 60초다. 톰캣을 따로 설치하면 함께 들어 있는 `server.xml`에 20초로 적혀 있다.

**요청을 100개 처리했을 때.** 요청 250개를 연달아 보내자 연결 하나에 100개, 100개, 50개씩 나뉘었다. 100번째 응답에 `Connection: close`가 붙어 왔다. `maxKeepAliveRequests`의 기본값이 100이다. 앞에서 1,000개를 보냈을 때 연결이 1개가 아니라 10개였던 것도 이 때문이다.

**일부 오류로 응답했을 때.** 상태 코드를 바꿔 보니 400, 500, 503은 연결을 끊었고 403, 404, 409, 502는 유지했다. 서버가 500을 계속 내면 요청마다 다시 연결하게 된다.

클라이언트 때문에 재사용하지 못할 때도 있다. 자바의 `HttpURLConnection`으로 404 응답을 10번 받으면서 상태 코드만 읽고 본문을 읽지 않았더니 연결이 10개 생겼다. 본문을 끝까지 읽자 1개로 줄었다.

## 쉬는 연결도 자리를 차지한다

쉬는 연결은 톰캣의 스레드를 붙잡지 않는다([톰캣 스레드 모델 글](/blog/tomcat-thread-model)에서 확인했다). 대신 `maxConnections`에는 들어간다.

`maxConnections`를 20, `keepAliveTimeout`을 5초로 두고 쉬는 연결을 먼저 붙인 다음 새 요청을 보냈다. 스레드 10개는 모두 놀고 있었다.

| 쉬는 연결 | 새 요청의 응답 시간 |
| --- | --- |
| 19개 | 3~6ms |
| 20개 | 약 4.7초 |

자리가 없으니 쉬는 연결 하나가 시간을 채우고 끊길 때까지 기다렸다. 기본값은 8,192개라 쉽게 차지 않는다. 그래도 사용자가 직접 붙는 서버에서 유지 시간을 길게 잡으면, 떠난 사용자의 연결이 그만큼 오래 남는다.

## 서버가 끊는 순간에 보낸 요청은 실패할 수 있다

클라이언트는 서버가 연결을 끊었다는 신호를 받아야 그 연결을 버린다. 신호가 오는 동안 요청을 보내면 이미 닫힌 연결로 보내게 된다.

![클라이언트와 서버가 엇갈리는 순서. 첫 요청의 응답 뒤 연결이 3초 쉰다. 서버가 연결을 끊는 신호를 보내는 동안 클라이언트가 같은 연결로 다음 POST를 보낸다. 신호와 요청이 엇갈려 요청은 이미 닫은 연결에 도착하고, 클라이언트는 응답 없이 연결이 끊긴다.](/posts/http-keep-alive/race.webp)

톰캣의 `keepAliveTimeout`을 3초로 두고, 중간에 프록시를 놓아 데이터가 한쪽으로 가는 데 10ms씩 걸리게 했다. JDK 17의 `HttpClient`로 POST를 보낸 뒤 2.9초에서 4.2초 사이를 쉬고, 다시 POST를 보냈다. 이렇게 500번을 한 묶음으로 여섯 번 돌렸다.

```text
IOException: HTTP/1.1 header parser
             received no bytes
```

다섯 번은 500번 가운데 2~13번이 이렇게 실패했다. 한 번은 86번이었는데, 다시 돌렸을 때는 나오지 않아 원인을 찾지 못했다. 세 묶음에서 시각을 기록해 보니 실패한 요청은 한 건을 빼고 모두 서버가 끊은 시점의 앞뒤 14ms 안에 있었다.

같은 조건에서 GET은 1,000번 모두 성공했다. JDK의 `HttpClient`는 재사용한 연결이 끊기면 GET을 새 연결로 다시 보낸다. POST는 서버가 이미 처리했을지 알 수 없어 다시 보내지 않는다. 주문이나 결제라면 두 번 처리될 수 있기 때문이다.

## 요청을 보내는 쪽이 먼저 정리한다

클라이언트가 쉬는 연결을 2초만 보관하게 바꿨다. 서버의 3초보다 짧다. POST를 2,000번 보내는 동안 실패가 없었다.

JDK 17의 `HttpClient`는 쉬는 연결을 1,200초까지 보관한다. 서버가 60초에 끊는다면 이 값을 더 짧게 줄인다.

```text
-Djdk.httpclient.keepalive.timeout=50
```

앞에 로드 밸런서가 있으면 로드 밸런서가 톰캣의 클라이언트다. AWS의 ALB는 쉬는 연결을 기본 60초 동안 보관한다. 내장 톰캣도 60초라 끊는 시점이 겹칠 수 있다. 이때는 톰캣을 더 길게 잡는다. 스프링 부트에서는 2.5부터 이렇게 적는다.

```properties
server.tomcat.keep-alive-timeout=75s
```

시간을 맞춰도 서버를 재시작하거나 네트워크가 끊기면 같은 실패가 생길 수 있다. 다시 보내야 하는 POST라면 서버가 중복 요청을 걸러 낼 수 있어야 한다.

## 정리

| 연결을 유지하면 | 대신 생기는 일 |
| --- | --- |
| 연결 준비 시간이 빠진다 | 쉬는 연결이 자리를 차지한다 |
| `TIME_WAIT`가 줄어든다 | 끊기는 순간의 요청이 실패할 수 있다 |

1. HTTP/1.1은 연결을 유지하는 것이 기본이다. 응답 본문을 끝까지 읽어야 다음 요청에 다시 쓸 수 있다.
2. 톰캣은 오래 쉰 연결, 요청 100개를 처리한 연결, 400이나 500 같은 오류를 응답한 연결을 끊는다.
3. 쉬는 연결의 보관 시간은 요청을 보내는 쪽을 받는 쪽보다 짧게 잡는다.

## 참고한 문서

- HTTP/1.1은 연결 유지가 기본이라는 규칙: [RFC 7230 6.3](https://www.rfc-editor.org/rfc/rfc7230.html#section-6.3)
- 60초, 20초, 요청 100개라는 기본값: [톰캣 HTTP 커넥터](https://tomcat.apache.org/tomcat-9.0-doc/config/http.html)
- 연결을 끊는 상태 코드 목록: [`Http11Processor` 소스](https://github.com/apache/tomcat/blob/9.0.54/java/org/apache/coyote/http11/Http11Processor.java)
- 쉬는 연결을 1,200초 보관하는 코드: [`ConnectionPool` 소스](https://github.com/openjdk/jdk/blob/jdk-17-ga/src/java.net.http/share/classes/jdk/internal/net/http/ConnectionPool.java)
- GET만 다시 보내는 코드: [`MultiExchange` 소스](https://github.com/openjdk/jdk/blob/jdk-17-ga/src/java.net.http/share/classes/jdk/internal/net/http/MultiExchange.java)
- 로드 밸런서의 60초: [AWS ALB 문서](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/application-load-balancers.html)
- `keep-alive-timeout` 설정이 생긴 버전: [Spring Boot 2.5 릴리스 노트](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.5-Release-Notes)
