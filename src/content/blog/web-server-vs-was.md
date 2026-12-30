---
title: '톰캣도 파일을 보내는데 nginx는 왜 앞에 둘까: 웹 서버와 WAS'
description: '톰캣 9와 nginx 1.20으로 웹 서버와 WAS의 차이를 확인했다. 느린 사용자 10명이 업로드하는 동안 다른 요청은 톰캣만 두면 4.9초를 기다렸고, nginx를 앞에 두면 11ms 안에 끝났다. 정적 파일과 WAS 장애 상황도 함께 실험했다.'
pubDate: '2022-03-29'
category: '테크'
subcategory: 'Web'
tags: ['Web', 'Tomcat', 'nginx']
image: '/posts/covers/web.webp'
alt: '옅은 하늘색 바탕에 파란 반투명 유리판과 원이 겹쳐 있는 추상 그림'
coverLabel: 'web'
coverTitle: '웹 서버와 WAS'
draft: false
publishAt: '2026-12-29'
---

> 웹 서버와 WAS는 무엇이 다르고, 왜 둘을 함께 쓸까?

웹 서버는 정적 파일을 보내고 WAS는 동적인 응답을 만든다고 배운다. 그런데 톰캣은 이미지나 CSS도 잘 보낸다. 톰캣 하나로 다 되는데 앞에 nginx를 두는 이유가 궁금해서, 톰캣 9.0.54와 nginx 1.20.2를 띄워 비교했다.

## 웹 서버는 코드를 실행하지 않는다

웹 서버는 요청한 주소에 맞는 파일을 찾아 그대로 보낸다. nginx가 보는 폴더에 `index.html`과 `hello.jsp`를 넣고 요청했다.

```text
GET /          → 200, index.html
GET /hello.jsp → 200, 아래 내용이 그대로 내려옴

<% String name = "member"; %>
<p>hello, <%= name %></p>
```

nginx는 JSP도 텍스트 파일로 보내서 자바 코드가 사용자에게 그대로 보였다. 이 코드를 실행해 `hello, member`를 만들려면 WAS(Web Application Server)가 필요하다. WAS는 요청이 올 때마다 코드를 실행해 응답을 만든다. 톰캣은 그중 서블릿과 JSP를 실행하는 서블릿 컨테이너다.

톰캣에는 파일을 보내는 `DefaultServlet`도 들어 있다. 그래서 톰캣만으로도 정적 파일과 동적 응답을 모두 처리할 수 있다.

## 느린 사용자가 톰캣의 스레드를 붙잡는다

톰캣은 서블릿을 실행하는 동안 요청마다 스레드를 하나씩 쓴다. 기본 최대치는 200개다. 실험에서는 10개로 줄이고, 느린 사용자 10명이 500KB를 초당 100KB로 업로드하게 했다. 그동안 다른 사용자가 간단한 `/hello`를 요청하면 얼마나 걸리는지 5번씩 세 차례 쟀다.

| 느린 사용자 | 톰캣만(ms) | nginx + 톰캣(ms) |
| --- | --- | --- |
| 없음 | 1~6 | 8~10 |
| 업로드 중 | 4,890~4,952 | 4~11 |
| 다운로드 중 | 4,643~4,678 | 7~217 |

톰캣만 두면 `/hello`는 업로드가 끝날 때까지 약 5초를 기다렸다. 스레드 10개가 모두 느린 사용자의 데이터를 기다리고 있었기 때문이다.

nginx는 업로드를 끝까지 받아 둔 다음 톰캣에 한 번에 넘긴다. 톰캣의 스레드가 업로드 하나에 묶인 시간은 중앙값으로 5,422ms에서 38ms가 됐다.

![느린 업로드 하나를 처리하는 동안 톰캣 스레드가 묶이는 시간. 톰캣만 두면 업로드가 이어지는 5.4초 내내 스레드가 묶인다. nginx를 앞에 두면 nginx가 업로드를 다 받은 뒤 톰캣에 넘겨 스레드는 0.04초만 쓰인다.](/posts/web-server-vs-was/slow-upload.webp)

다운로드는 서블릿이 만든 5MB 응답을 초당 1MB로 받게 했다. 이번에는 nginx가 톰캣의 응답을 먼저 받아 두고 사용자에게 천천히 보낸다. 스레드가 묶인 시간은 5,170ms에서 659ms로 줄었다.

nginx도 요청을 기다리지만 연결마다 스레드를 하나씩 쓰지 않는다. 워커 프로세스 하나가 여러 연결을 돌아가며 처리해서, 느린 연결 10개가 있어도 다른 요청을 받을 수 있다.

느린 사용자가 없을 때는 톰캣만 둔 쪽이 몇 ms 빨랐다. nginx를 한 번 더 거치기 때문이다. 이 실험에서는 nginx를 도커로 띄워 그 네트워크 시간도 들어 있다.

## 정적 파일이라고 늘 스레드를 묶지는 않는다

정적 파일도 스레드를 묶는지 보려고, 느린 사용자 10명에게 5MB 파일을 톰캣이 직접 보내게 했다.

| 톰캣이 5MB 파일을 보낼 때 | `/hello` 응답 |
| --- | --- |
| 기본 설정 | 1~9ms |
| `useSendfile="false"` | 4,576~4,695ms |

톰캣의 NIO 커넥터는 48KB보다 큰 파일을 보낼 때 운영체제의 `sendfile`을 쓴다. 서블릿 스레드는 어떤 파일을 보낼지만 정하고 돌아가고, 전송은 따로 진행된다. 이 기능을 끄자 스레드가 다시 5초 가까이 묶였다.

스레드만 놓고 보면 이런 정적 파일 때문에 nginx를 둘 필요는 없었다. 차이는 업로드와 서블릿이 만든 큰 응답에서 났다.

## WAS가 죽어도 응답할 곳이 남는다

톰캣 두 대 앞에 nginx를 두고 `/hello`를 9초 동안 차례로 518번 요청했다. 3초쯤 지났을 때 톰캣 한 대를 강제로 껐다.

```text
톰캣 A의 응답: 430번
톰캣 B의 응답:  88번 (중간에 종료)
실패:            0번
```

nginx는 B와의 연결이 끊기자 같은 요청을 A로 다시 보냈다. 가장 오래 걸린 요청도 41ms였다. 다만 `POST`는 이미 톰캣으로 보냈다면 기본 설정에서는 다시 보내지 않는다. 주문이 두 번 들어갈 수 있기 때문이다.

뒤에 있는 톰캣이 모두 꺼졌을 때는 이렇게 됐다.

| 요청 | nginx + 톰캣 | 톰캣만 |
| --- | --- | --- |
| `/` (정적) | 200 | 연결 실패 |
| `/hello` (동적) | 502 | 연결 실패 |

동적인 응답은 어느 쪽이든 만들 수 없다. 그래도 nginx가 있으면 정적 페이지는 계속 열리고, 502 대신 점검 안내 페이지를 보여 줄 수도 있다.

## nginx를 앞에 두면 달라지는 것

nginx가 요청과 응답을 받아 두면서 생기는 일도 있다.

- 요청 본문은 기본 1MB까지만 받는다. 더 큰 파일을 올리면 톰캣에 닿기 전에 413이 난다. `client_max_body_size`로 늘린다.
- 톰캣은 업로드가 다 끝난 뒤에야 요청을 받는다. 올라오는 도중에 처리해야 한다면 `proxy_request_buffering`을 끈다.
- 서버가 조금씩 흘려보내는 응답은 모였다가 늦게 도착할 수 있다. SSE 같은 응답에는 `proxy_buffering`을 끈다.

서버가 한 대고 느린 업로드도 없다면 톰캣만으로 시작해도 된다. 관리할 서버가 하나 줄어든다.

## 정리

| | 웹 서버 (nginx) | WAS (톰캣) |
| --- | --- | --- |
| 하는 일 | 파일을 보내고 요청을 넘긴다 | 코드를 실행해 응답을 만든다 |
| 느린 사용자 | 연결만 들고 기다린다 | 서블릿 스레드가 묶인다 |

1. 웹 서버는 파일을 그대로 보내고, WAS는 코드를 실행한다. 톰캣은 둘 다 할 수 있다.
2. 앞에 nginx를 두면 느린 사용자를 대신 기다려 준다. 업로드 하나에 묶이는 톰캣 스레드의 시간이 5.4초에서 0.04초로 줄었다.
3. 톰캣이 여러 대라면 한 대가 꺼져도 다른 쪽으로 요청을 넘긴다.

## 참고한 문서

- 톰캣이 정적 파일을 보내는 방법: [`DefaultServlet` 문서](https://tomcat.apache.org/tomcat-9.0-doc/default-servlet.html)
- 스레드 기본값과 `sendfile`: [톰캣 HTTP 커넥터](https://tomcat.apache.org/tomcat-9.0-doc/config/http.html)
- 요청과 응답을 받아 두는 설정: [`proxy_request_buffering`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_request_buffering), [`proxy_buffering`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering)
- 다른 서버로 다시 보내는 조건과 `POST` 예외: [`proxy_next_upstream`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_next_upstream)
- 본문 크기 1MB 제한과 413: [`client_max_body_size`](https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size)
