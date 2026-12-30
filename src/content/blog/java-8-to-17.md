---
title: '코드는 그대로인데 왜 날짜 끝에 점이 붙을까: Java 8에서 17로'
description: 'Java 8로 컴파일한 같은 클래스 파일을 8과 17에서 실행했다. 날짜 끝에 점이 하나 붙었고, 8에서 저장한 날짜를 17이 읽지 못했다. @PostConstruct 메서드는 오류 없이 호출되지 않았다. 실행이 막히는 변화와 조용히 달라지는 변화를 나눠 적었다.'
pubDate: '2022-07-05'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'JDK 17', 'Upgrade']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'Java 8 → 17'
draft: false
publishAt: '2027-01-06'
---

> Java 8로 만든 프로그램을 17에서 그대로 실행하면 똑같이 동작할까?

무엇이 바뀌었는지는 문서에 적혀 있다. 그 변화가 실행 결과에 어떻게 나타나는지 작은 예제로 확인했다.

## 문서에서 고르고 예제로 확인했다

Oracle의 [JDK 17 마이그레이션 가이드](https://docs.oracle.com/en/java/javase/17/migrate/index.html)와 OpenJDK의 변경 제안서(JEP)에서 8과 17 사이의 변화를 확인하고, 서버 코드에서 만나기 쉬운 것만 골랐다.

| 문서에 적힌 변화 | 돌려 본 예제 |
| --- | --- |
| 나라별 표기 ([JEP 252](https://openjdk.org/jeps/252)) | 날짜와 금액을 출력하고 다시 읽기 |
| Java EE 모듈 제거 ([JEP 320](https://openjdk.org/jeps/320)) | `@PostConstruct`, `DatatypeConverter` 쓰기 |
| GC와 로그 옵션 정리 ([JEP 363](https://openjdk.org/jeps/363), [JEP 271](https://openjdk.org/jeps/271)) | 옛 옵션 6개로 시작하기 |
| JDK 내부 차단 ([JEP 396](https://openjdk.org/jeps/396), [JEP 403](https://openjdk.org/jeps/403)) | `String`의 내부 필드 열기 |
| 기본 GC 변경 ([JEP 248](https://openjdk.org/jeps/248)) | 선택된 GC 출력하기 |
| 문자열 저장 방식 ([JEP 254](https://openjdk.org/jeps/254)) | 문자열 100만 개의 메모리 재기 |
| 자세한 NPE 메시지 ([JEP 358](https://openjdk.org/jeps/358)) | `null`인 객체의 필드 읽기 |
| `--release` 옵션 ([JEP 247](https://openjdk.org/jeps/247)) | 17로 컴파일해 8에서 실행하기 |

마지막 예제를 빼면 모두 Java 8u332로 한 번만 컴파일하고, 같은 클래스 파일을 두 버전에서 실행했다.

```bash
$JDK8/bin/javac Dates.java
$JDK8/bin/java Dates
$JDK17/bin/java Dates
```

다시 컴파일하지 않았으니, 결과가 다르다면 실행 환경 때문이다.

## 날짜 끝에 점이 하나 붙었다

한국어 환경에서 날짜와 금액을 기본 형식으로 출력했다.

```java
DateFormat.getDateInstance()
    .format(date);
NumberFormat
    .getCurrencyInstance(Locale.KOREA)
    .format(12000);
```

| | Java 8 | Java 17 |
| --- | --- | --- |
| 날짜 | `2022. 7. 5` | `2022. 7. 5.` |
| 금액 | `￦12,000` | `₩12,000` |

날짜에는 마지막 점이 생겼다. 금액은 비슷해 보이지만 원화 기호가 다른 글자다. 8은 전각 기호(U+FFE6), 17은 일반 기호(U+20A9)를 쓴다.

Java 9부터 나라별 표기를 유니코드 컨소시엄이 관리하는 CLDR에서 가져오기 때문이다. 8은 JDK에 따로 들어 있던 옛 데이터를 썼다.

화면에만 보인다면 점 하나 차이다. 이 글자를 저장했다가 다시 읽으면 문제가 된다.

![Java 8이 저장한 날짜 2022. 7. 5를 Java 17이 읽으면 실패하는 그림. Java 17은 끝에 점이 있는 2022. 7. 5. 를 기대한다.](/posts/java-8-to-17/date-dot.webp)

17의 `DateFormat`은 끝에 점이 없는 날짜를 읽지 못하고 `ParseException`을 던졌다. 파일이나 다른 시스템에 옛 형식이 남아 있다면 업그레이드한 뒤에야 오류가 난다. 서버를 한 대씩 교체하는 동안에는 두 형식이 함께 만들어진다.

형식을 직접 적으면 두 버전의 결과가 같다.

```java
DateTimeFormatter
    .ofPattern("yyyy. M. d");
```

저장하거나 주고받는 날짜에는 `2022-07-05` 같은 ISO 형식을 쓴다. 당장 고칠 곳이 많다면 `-Djava.locale.providers=COMPAT`으로 옛 데이터를 쓸 수 있다. 17에서 이 옵션을 넣자 날짜와 금액이 모두 8과 같게 나왔다. 고칠 시간을 버는 용도로만 쓴다.

## 초기화 메서드가 불리지 않았다

스프링 빈에 `@PostConstruct`를 붙이고 값이 채워졌는지 출력했다. 스프링은 5.3.20이다.

```java
public class Cache {
  boolean ready;

  @PostConstruct
  public void init() {
    ready = true;
  }
}
```

| 실행 환경 | `ready` |
| --- | --- |
| Java 8 | `true` |
| Java 17 | `false` |
| Java 17 + 라이브러리 | `true` |

17에서는 `init()`이 불리지 않았다. 예외도 경고도 없었다.

`javax.annotation` 패키지는 Java 11에서 JDK에서 빠졌다. JDK에서 애너테이션을 읽는 [`AnnotationParser`](https://github.com/openjdk/jdk17u/blob/master/src/java.base/share/classes/sun/reflect/annotation/AnnotationParser.java)는 애너테이션의 클래스를 찾지 못하면 오류를 내지 않고 건너뛴다. 그래서 스프링도 이 메서드에 `@PostConstruct`가 붙었는지 알 수 없다.

라이브러리를 직접 추가하면 다시 불린다.

```groovy
implementation 'jakarta.annotation:' +
  'jakarta.annotation-api:1.3.5'
```

Spring Boot 2.x의 스타터에는 이 라이브러리가 들어 있어 영향을 받지 않는다. 스프링만 따로 쓰는 배치나 오래된 프로젝트에서 확인할 부분이다.

17에서 다시 컴파일하면 `package javax.annotation does not exist` 오류로 바로 알 수 있다. 이미 만들어 둔 jar를 그대로 옮길 때 조용히 지나간다.

## 실행해야 드러나는 클래스

`javax.xml.bind`도 11에서 함께 빠졌다. 바이트를 16진수 글자로 바꿀 때 자주 쓰던 `DatatypeConverter`가 여기에 있다.

이 클래스를 쓰는 프로그램은 17에서도 시작했다. 그 줄에 도착해서야 `NoClassDefFoundError`가 났다. 가끔 쓰는 기능이라면 배포하고 한참 뒤에 알 수도 있다.

실행하지 않고 찾을 수도 있다. JDK에 들어 있는 `jdeps`가 두 문제를 모두 찾아냈다.

```bash
jdeps --multi-release 17 \
  --missing-deps app.jar
```

```
Ann ->
  javax.annotation.PostConstruct
Jaxb ->
  javax.xml.bind.DatatypeConverter
```

실제 프로젝트에서는 라이브러리에 있는 클래스도 없다고 나온다. `--class-path`로 라이브러리 경로를 함께 넘긴다.

## 옛 옵션 때문에 시작하지 못한다

JVM은 모르는 옵션을 받으면 시작하지 않는다. 8에서 쓰던 옵션을 17에 하나씩 넣어 봤다.

| 옵션 | 17의 결과 |
| --- | --- |
| `UseConcMarkSweepGC` | 시작 실패 |
| `MaxPermSize` | 시작 실패 |
| `PrintGCDateStamps` | 시작 실패 |
| `UseGCLogFileRotation` | 시작 실패 |
| `PrintGCDetails` | 경고 후 시작 |
| `Xloggc` | 경고 후 시작 |

8에서는 `MaxPermSize`만 무시한다는 경고가 나오고 모두 시작했다. GC 로그 옵션은 9부터 `-Xlog` 하나로 합쳐졌다. 옛 옵션을 무엇으로 바꾸는지는 [`java` 명령 문서](https://docs.oracle.com/en/java/javase/17/docs/specs/man/java.html)에 표로 나와 있다. 배포 스크립트와 환경 변수에 남은 옵션부터 확인한다.

## JDK 안쪽을 건드리는 코드

`String`의 내부 필드를 리플렉션으로 열어 봤다. 8에서는 열렸고 17에서는 `InaccessibleObjectException`이 났다. 16부터 JDK 내부는 기본으로 막혀 있다.

내 코드보다 오래된 라이브러리에서 만나기 쉽다. 먼저 라이브러리를 올리고, 방법이 없을 때만 필요한 패키지를 연다.

```bash
java --add-opens \
  java.base/java.lang=ALL-UNNAMED \
  -jar app.jar
```

## GC가 바뀐다

GC를 따로 정하지 않으면 8은 Parallel GC, 17은 G1을 골랐다. G1은 9부터 기본값이다. 처리량보다 멈추는 시간을 줄이는 쪽이라, 전에 맞춰 둔 힙 크기와 알림 기준을 다시 봐야 한다.

CPU를 1개로 제한하자 두 버전 모두 Serial GC를 골랐다. 작은 컨테이너에서는 G1이 아닐 수 있다. 어떤 GC를 쓰는지 로그로 확인하고, 필요하면 옵션으로 정한다.

## 고치지 않아도 좋아지는 것

영문과 숫자로 된 문자열 100만 개를 만들고 쓴 메모리를 쟀다.

| 문자열 | Java 8 | Java 17 |
| --- | --- | --- |
| 영문·숫자 | 92MB | 72MB |
| 한글 포함 | 95MB | 95MB |

9부터 영문과 숫자만 있는 문자열은 한 글자를 1바이트로 저장한다. 한글이 섞이면 전처럼 2바이트라 줄지 않았다.

`NullPointerException`은 무엇이 비어 있었는지 알려 준다. `u.a.city.length()`에서 `a`가 `null`일 때 8은 줄 번호만, 17은 다음 메시지까지 남겼다.

```
Cannot read field "city"
because "<local1>.a" is null
```

## 컴파일은 17, 실행은 8일 때

한 번에 옮기지 못하면 17로 컴파일하고 8에서 실행하는 기간이 생긴다. `ByteBuffer.flip()`을 부르는 코드를 두 방법으로 컴파일해 8에서 실행했다.

| 컴파일 옵션 | 8에서 실행 |
| --- | --- |
| `-source 8 -target 8` | 실패 |
| `--release 8` | 정상 |

앞의 방법은 `NoSuchMethodError`로 멈췄다. 문법만 8에 맞추고, 클래스 목록은 17의 것을 쓰기 때문이다. `--release`는 8에 있던 메서드인지까지 확인한다.

## 정리

1. 옮기기 전에 `jdeps`로 없어진 클래스를 찾고, 배포 스크립트의 JVM 옵션을 17로 실행해 본다.
2. 기본 형식으로 만든 날짜와 금액을 저장하거나 비교하는 곳을 찾는다.
3. 시작에 성공한 뒤에도 초기화 메서드가 불렸는지, GC가 무엇인지 확인한다.
4. 옮기는 동안 8에서도 실행해야 한다면 `--release 8`로 컴파일한다.
