---
title: 'GC는 어떻게 치울까: 같은 프로그램을 수집기 네 개로 돌려 보기'
description: 'JVM은 힙을 Young과 Old로 나눠 젊은 객체부터 자주 치운다. 객체의 나이가 쌓이는 과정을 GC 로그로 보고, 같은 프로그램을 Serial, Parallel, G1, ZGC로 돌려 멈춤 시간과 처리 시간을 비교했다.'
pubDate: '2021-12-07'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'JVM', 'GC']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'GC 알고리즘'
draft: false
publishAt: '2026-12-21'
---

> GC는 쓰레기를 어떤 방식으로 치울까?

[지난 글](/blog/jvm-gc-reachability)에서는 GC가 무엇을 지우는지 봤다. GC 루트에서 닿지 않는 객체가 대상이다. 이번에는 어떻게 지우는지다. 지울 객체를 찾는 일보다 치우는 동안 프로그램을 얼마나 멈추느냐가 수집기마다 다르다. JDK 17에서 객체가 나이를 먹는 과정을 로그로 보고, 같은 프로그램을 수집기 네 개로 돌려 비교했다.

## 치우는 방법 세 가지

수집기는 모두 살아 있는 객체를 표시(mark)하는 데서 시작한다. 그다음 처리 방식은 크게 셋이다.

- **마크-스윕(mark-sweep)**: 표시되지 않은 객체 자리를 빈 공간으로 돌린다. 빠르지만 빈칸이 군데군데 흩어져 큰 객체를 넣을 자리가 모자랄 수 있다.
- **마크-컴팩트(mark-compact)**: 살아 있는 객체를 한쪽으로 밀어 붙인다. 빈칸이 한 덩어리로 모이지만 객체를 옮기고 참조를 고치는 만큼 오래 걸린다.
- **복사(copying)**: 살아 있는 객체만 다른 칸으로 복사하고 원래 칸은 통째로 비운다. 산 객체가 적을수록 빠르다. 대신 복사받을 빈칸이 늘 필요하다.

복사 방식은 살아남는 객체가 적을 때 싸다. JVM이 힙을 세대로 나누는 이유가 여기 있다.

## 대부분의 객체는 금방 죽는다

HotSpot JVM은 힙을 새 객체가 생기는 Young 영역과 오래 산 객체가 사는 Old 영역으로 나눈다. Young은 다시 Eden과 Survivor 두 칸으로 나뉜다.

![JVM 힙의 세대 구조. Young 영역의 Eden에서 새 객체가 생기고 대부분 그 자리에서 죽는다. 살아남은 객체는 두 Survivor 칸을 번갈아 오가며 나이가 늘고, 나이가 15에 닿으면 Old 영역으로 옮겨진다.](/posts/gc-algorithms/heap.webp)

정말 대부분이 금방 죽는지 확인했다. 100바이트 배열을 1,000만 개 만들면서 대부분은 바로 버리고, 100개 중 하나는 최근 8,000개만 들고 있다가 버리고, 1,000개 중 하나는 끝까지 들고 있는 프로그램이다. 수집기 중 가장 단순한 Serial GC로 돌리고, `-Xlog:gc+age=trace`로 Survivor에 남은 객체의 나이별 크기를 찍었다.

```text
java -XX:+UseSerialGC -Xmx128m -Xmn24m -Xlog:gc,gc+age=trace Age
```

열한 번째 Young GC의 로그다.

```text
GC(10) Desired survivor size 1245184 bytes, new threshold 15 (max threshold 15)
GC(10) - age   1:     201480 bytes,     201480 total
GC(10) - age   2:     201480 bytes,     402960 total
GC(10) - age   3:     201480 bytes,     604440 total
GC(10) - age   4:     208904 bytes,     813344 total
GC(10) - age   5:     159072 bytes,     972416 total
GC(10) - age   6:      20160 bytes,     992576 total
GC(10) - age   7:      20160 bytes,    1012736 total
GC(10) - age   8:      58216 bytes,    1070952 total
GC(10) - age   9:      20160 bytes,    1091112 total
GC(10) - age  10:      20160 bytes,    1111272 total
GC(10) Pause Young (Allocation Failure) 21M->1M(125M) 0.273ms
```

Young GC 한 번에 21MB 가운데 1MB만 살아남았다(`21M->1M`). 나머지 20MB는 복사할 필요도 없이 Eden을 비우는 것으로 끝난다. 그래서 멈춤이 0.27ms로 짧다.

나이 표를 보면 객체의 수명이 그대로 드러난다. 나이 1~5에 약 200KB씩 있는 것은 잠깐 들고 있던 객체다. 다섯 번쯤 살아남다가 목록에서 밀려나 죽는다. 나이 6 이후에 20KB씩 남은 것은 끝까지 들고 있는 객체다. Young GC를 한 번 버틸 때마다 나이가 1씩 늘고, 나이 15에 닿으면 다음 GC에서 Old로 옮겨진다. 실행 끝까지 Young GC는 59번 돌았고 Old를 치우는 Full GC는 한 번도 없었다.

Young 크기를 줄이면 모습이 달라진다. `-Xmn16m`으로 돌리면 Survivor가 작아져 JVM이 기준 나이를 15에서 6, 7로 낮춘다. 잠깐 쓰고 버릴 객체까지 Old로 넘어가 GC 뒤 힙 사용량이 실행 끝에 6MB까지 쌓였다. `-Xmn24m`에서는 2MB였다. Survivor가 모자라면 젊은 쓰레기가 Old를 채운다.

## 수집기 네 개로 같은 프로그램 돌리기

이번에는 조금 더 무거운 프로그램을 만들었다. 1KB 배열 30만 개(약 300MB)를 계속 들고 있으면서, 64~255바이트짜리 임시 배열을 2억 개 만든다. 들고 있는 배열도 200번에 한 번씩 새것으로 바꿔서 Old에도 쓰레기가 생기게 했다. 힙은 1GB(`-Xms1g -Xmx1g`)로 고정하고, 수집기마다 세 번씩 돌린 중앙값을 적었다. PC는 논리 코어 20개다.

처음 짠 코드는 임시 배열을 만들기만 하고 쓰지 않았다. 그랬더니 JIT가 할당 자체를 없애서 GC가 거의 돌지 않았다. 임시 배열을 작은 링 버퍼에 넣어 바깥으로 새어 나가게 하자 의도한 만큼 할당이 일어났다.

| 수집기 | 실행 시간 | 멈춤 횟수 | 멈춤 합계 | 가장 긴 멈춤 |
| --- | --- | --- | --- | --- |
| Serial | 4,398ms | 131 | 858ms | 118ms |
| Parallel | 3,879ms | 131 | 345ms | 55ms |
| G1 | 5,520ms | 121 | 1,060ms | 50ms |
| ZGC | 5,510ms | 208 | 1.3ms | 0.03ms |

**Serial**은 GC 스레드 하나로 일한다. Young GC는 보통 5ms 안팎이지만 Old가 차서 Full GC가 두 번 돌 때마다 프로그램이 100ms 넘게 멈췄다.

```text
GC(59) Pause Full (Allocation Failure) 971M->333M(989M) 118.376ms
```

**Parallel**은 같은 일을 여러 스레드로 나눈다. 횟수는 Serial과 같은데 멈춤 합계가 40% 수준이고 Full GC도 30ms 안쪽이다. 실행 시간도 넷 중 가장 짧았다. 멈추는 동안 코어를 모두 써서 빨리 끝내는 방식이라, 처리량이 중요한 배치 작업에 맞다.

**G1**은 JDK 9부터 기본 수집기다. 힙을 같은 크기의 작은 구역(region)으로 나누고, Old 구역도 쓰레기가 많은 곳부터 Young과 함께 조금씩 치운다. 로그에서 `Pause Young (Mixed)`가 19번 보이는데, 이게 Old 구역을 함께 치운 멈춤이다. 그 덕분에 Full GC는 한 번도 없었고 가장 긴 멈춤도 50ms로 Serial의 절반에 못 미친다. 대신 멈춤 합계는 넷 중 가장 컸다. Old 구역을 고르려고 프로그램과 동시에 표시 작업을 돌리고(`Concurrent Mark Cycle` 20번), 그 결과를 마무리하는 `Pause Remark`, `Pause Cleanup` 멈춤도 따로 든다.

**ZGC**는 가장 긴 멈춤이 0.03ms다. 표시와 객체 이동까지 프로그램과 동시에 하고, 잠깐 멈추는 것은 시작과 끝을 맞추는 순간뿐이다. 그런데 실행 시간은 G1과 비슷하게 길었다. 로그를 보니 다른 줄이 섞여 있었다.

```text
Allocation Stall (main) 23.649ms
```

ZGC가 동시에 치우는 속도보다 프로그램이 할당하는 속도가 빨라서, 빈 공간이 날 때까지 메인 스레드가 기다린 것이다. 1GB 힙에서 이런 대기가 50번 안팎, 합쳐서 약 1.5초였다. 멈춤 시간에는 잡히지 않지만 프로그램 입장에서는 멈춘 것과 같다. 힙을 2GB로 늘리자 대기가 한 번도 없었고 실행 시간도 4,422ms로 줄었다. 그때도 가장 긴 멈춤은 0.03ms 아래였다. ZGC는 멈춤을 줄이는 대신 여유 메모리를 더 쓴다.

## 정리

| | 치우는 방식 | 이 실험에서 본 것 |
| --- | --- | --- |
| Serial | 스레드 하나, Young은 복사·Old는 마크-컴팩트 | Full GC 때 100ms 넘게 멈춘다 |
| Parallel | Serial과 같은 방식을 여러 스레드로 | 실행 시간이 가장 짧다 |
| G1 | 구역 단위, Old도 조금씩 함께 치운다 | Full GC 없이 멈춤을 50ms 안으로 묶는다 |
| ZGC | 표시와 이동을 프로그램과 동시에 | 멈춤은 0.1ms 아래, 힙이 빠듯하면 할당 대기가 생긴다 |

1. 대부분의 객체는 Young GC 한 번을 넘기지 못한다. 이 실험에서는 21MB 중 1MB만 살아남았다. 그래서 Young은 복사 방식으로 자주, 짧게 치운다.
2. 수집기 선택은 처리량과 멈춤 시간 사이의 선택이다. 같은 1GB 힙에서 Parallel은 가장 빨리 끝났고, ZGC는 가장 짧게 멈췄다.
3. ZGC의 할당 대기처럼 GC 로그에 다른 이름으로 찍히는 대기까지 봐야 프로그램이 실제로 얼마나 기다렸는지 알 수 있다. 멈춤 시간에는 이 대기가 잡히지 않는다.

## 참고한 문서

- 객체 대부분이 일찍 죽는다는 가정과 세대 구분: [GC 튜닝 가이드](https://docs.oracle.com/en/java/javase/17/gctuning/garbage-collector-implementation.html)
- Serial, Parallel, G1, ZGC의 차이: [Available Collectors](https://docs.oracle.com/en/java/javase/17/gctuning/available-collectors.html)
- G1의 구역과 Mixed 수집: [G1 문서](https://docs.oracle.com/en/java/javase/17/gctuning/garbage-first-g1-garbage-collector1.html)
- ZGC에 여유 메모리가 필요한 이유: [ZGC 문서](https://docs.oracle.com/en/java/javase/17/gctuning/z-garbage-collector1.html)
- G1이 기본이 된 버전: [JEP 248](https://openjdk.org/jeps/248)
