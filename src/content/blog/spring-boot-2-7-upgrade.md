---
title: '버전만 올렸는데 왜 운영 설정이 바뀔까: Spring Boot 2.3에서 2.7로'
description: '같은 코드를 Spring Boot 2.3.12와 2.7.0에서 돌렸다. 기동하다 멈추는 변화와, 기동은 되는데 결과만 달라지는 변화를 나눠 확인했다. 운영 프로필이 테스트 주소를 읽고, 실패하던 테스트는 실행되지 않은 채 빌드가 성공했다.'
pubDate: '2022-06-21'
category: '테크'
subcategory: 'Spring'
tags: ['Spring', 'Spring Boot', 'Upgrade']
image: '/posts/covers/spring.webp'
alt: '연둣빛 반투명한 잎사귀 모양 판들이 겹쳐 휘어 오르는 추상 그림'
coverLabel: 'spring'
coverTitle: 'Boot 2.3 → 2.7'
draft: false
publishAt: '2027-01-04'
---

> 버전만 올렸는데 기동까지 됐다면 끝난 걸까?

Spring Boot를 2.3에서 2.7로 올리면 무엇이 달라지는지 작은 예제로 확인했다. 코드는 그대로 두고 라이브러리만 2.3.12와 2.7.0으로 바꿔 Java 17에서 돌렸다.

달라진 것은 두 종류였다. 기동하다 멈춰서 바로 알 수 있는 것과, 기동은 되는데 결과가 달라지는 것이다. 놓치기 쉬운 뒤쪽부터 적는다.

## 운영 프로필이 테스트 주소를 읽었다

한 파일에 운영 설정과 기본 설정을 함께 적었다. 운영 설정이 위에 있다.

```yaml
spring:
  profiles: prod
pay:
  url: real-pay
---
pay:
  url: test-pay
```

`prod` 프로필로 실행하고 `pay.url`을 출력했다.

| 버전 | `pay.url` |
| --- | --- |
| 2.3.12 | `real-pay` |
| 2.7.0 | `test-pay` |

2.7에서도 기동은 끝까지 됐다. 결제 주소만 테스트용으로 바뀌었다.

![같은 application.yml을 두 버전이 다르게 읽는 그림. 위 문서는 prod 전용 real-pay, 아래 문서는 공통 test-pay다. 2.3은 프로필 문서가 이겨 real-pay, 2.7은 아래 문서가 이겨 test-pay가 된다.](/posts/spring-boot-2-7-upgrade/profile-order.webp)

2.3은 문서의 순서와 상관없이 프로필이 붙은 문서를 우선했다. 2.4부터는 파일에 적힌 순서대로 읽고, 아래 문서가 위 문서를 덮어쓴다. `application-prod.yml`처럼 파일을 나눠 쓰면 두 버전 모두 프로필 파일이 이겼다.

한 파일에 쓴다면 기본값을 위에, 프로필 설정을 아래에 둔다.

```yaml
pay:
  url: test-pay
---
spring:
  config:
    activate:
      on-profile: prod
pay:
  url: real-pay
```

2.7은 `spring.profiles`를 `spring.config.activate.on-profile`로 바꾸라는 경고를 남긴다. 경고대로 이름만 바꾸고 순서를 그대로 두면 여전히 `test-pay`가 나온다. 이름을 고칠 때 순서도 함께 본다.

## 실패하던 테스트가 사라졌다

1과 2가 같은지 비교하는, 반드시 실패하는 JUnit 4 테스트를 하나 만들었다.

| 버전 | 찾은 테스트 | 결과 |
| --- | --- | --- |
| 2.3.12 | 1 | 실패 |
| 2.7.0 | 0 | 성공 |

2.4부터 `spring-boot-starter-test`에서 Vintage 엔진이 빠졌다. JUnit 5에서 JUnit 4 테스트를 실행해 주는 부품이다. 이 부품이 없으면 `org.junit.Test`가 붙은 테스트를 찾지 못한다. 2.7의 Gradle 빌드는 `BUILD SUCCESSFUL`로 끝났다.

JUnit 4도 함께 빠지므로 보통은 컴파일 오류로 먼저 알게 된다. 위 결과는 `junit:junit`을 직접 추가했을 때다. 컴파일 오류를 없애려고 이 의존성만 넣으면 같은 상황이 된다. 아래 엔진까지 넣자 테스트가 다시 실행되고 실패했다.

```groovy
testRuntimeOnly 'org.junit.vintage:' +
  'junit-vintage-engine'
```

그래서 버전을 올린 뒤에는 실행된 테스트 개수도 전과 비교한다.

## 배포할 파일이 두 개가 됐다

2.5부터 Gradle로 빌드하면 파일이 하나 더 생긴다. war 프로젝트에서는 이렇게 나왔다.

```
demo-1.0-plain.war
demo-1.0.war
```

`demo-1.0.war`는 `java -jar`로 실행할 수 있다. `plain`이 붙은 파일은 실행 정보가 없어 시작하지 못한다. 전에는 Boot 플러그인이 기본 `war` 작업을 꺼 두었는데, 2.5부터 끄지 않고 이름만 구분한다.

배포 스크립트가 `*.war`의 첫 번째 파일을 집는다면 이름순으로 앞선 `plain`이 걸린다. 쓰지 않는다면 끈다. jar 프로젝트에서는 `jar`로 바꿔 적는다.

```groovy
tasks.named('war') {
  enabled = false
}
```

## 오류 응답에서 message가 빠졌다

예외를 던지는 API를 호출하고 기본 오류 응답을 비교했다. 2.3에는 빈 `message`가 있었다.

```json
{
  "status": 500,
  "error": "Internal Server Error",
  "message": "",
  "path": "/err"
}
```

2.7에는 `message` 항목이 아예 없다. 2.5에서 바뀐 부분이다. 화면이나 앱에서 `message`를 문자열로 가정하고 쓰고 있었다면 그쪽에서 오류가 날 수 있다.

## 기동하다 멈추는 것들

다음은 2.3에서 기동되고 2.7에서 실패했다. 바뀐 버전은 릴리스 노트에서 찾았다.

| 코드 | 버전 |
| --- | --- |
| 서로를 주입받는 두 빈 | 2.6 |
| `/files/**/info` 경로 | 2.6 |
| Springfox 2.9.2 | 2.6 |
| JPA가 만든 테이블에 넣는 `data.sql` | 2.5 |
| 프로필 문서 안의 `profiles.include` | 2.4 |

### 순환 참조

A가 B를, B가 A를 주입받으면 2.6부터 기동을 거부한다. 오류 메시지가 어느 빈끼리 물려 있는지 그려 준다. `spring.main.allow-circular-references=true`로 되돌릴 수 있지만, 두 빈이 함께 쓰는 부분을 다른 빈으로 빼는 편이 낫다.

### 경로 비교 방식과 Springfox

2.6부터 요청 경로를 비교하는 기본 방식이 `AntPathMatcher`에서 `PathPatternParser`로 바뀌었다. 새 방식은 `**`를 경로의 끝에서만 받는다. 그래서 `/files/**/info`는 기동할 때 거부된다.

Springfox도 같은 이유로 멈춘다. 예전 방식의 경로 정보를 꺼내려다 값이 없어 `NullPointerException`이 난다. 다음 설정을 넣자 둘 다 기동됐다.

```yaml
spring.mvc.pathmatch:
  matching-strategy: ant-path-matcher
```

릴리스 노트에는 Actuator를 Springfox와 함께 쓰면 기동에 실패할 수 있다고 따로 적혀 있다. 이 설정은 Actuator의 경로에는 적용되지 않는다. Springfox는 2020년 7월의 3.0.0 이후 새 버전이 없으니 springdoc-openapi로 옮기는 것도 함께 검토한다.

### data.sql의 실행 시점

2.5부터 `data.sql`은 Hibernate가 테이블을 만들기 전에 실행된다. 엔티티로 만든 `car` 테이블에 값을 넣던 예제는 `Table "CAR" not found`로 멈췄다. `spring.jpa.defer-datasource-initialization=true`를 넣자 전처럼 테이블을 만든 뒤에 실행됐다.

### 프로필 안에서 다른 프로필 부르기

`prod` 문서 안에 `spring.profiles.include: common`을 적던 방식은 2.4부터 오류가 난다. 공통 영역에 그룹으로 적으면 `prod`를 켤 때 `common`도 켜진다.

```yaml
spring:
  profiles:
    group:
      prod: common
```

## H2로 테스트한다면

Boot 2.7은 H2를 1.4.200에서 2.1.212로 올린다. H2 2에서는 `user`가 예약어라 `User` 엔티티의 테이블이 만들어지지 않았다. 로그에 문법 오류가 남았지만 기동은 끝까지 됐다. 이런 테이블은 처음 조회할 때 실패한다. `@Table(name = "users")`처럼 이름을 바꾸면 피할 수 있다.

## 정리

올리기 전후에 다음을 비교한다.

1. 운영 프로필로 읽은 설정값. 특히 외부 주소와 DB 주소
2. 실행된 테스트의 개수
3. 빌드가 만든 파일과 배포 스크립트가 고르는 파일
4. 실패했을 때의 응답 본문
5. 기동 로그의 경고와 오류

2.3에서 2.7로 한 번에 올리면 네 버전의 변화가 섞인다. 2.4, 2.5, 2.6을 하나씩 거치면 어느 버전에서 달라졌는지 알기 쉽다. 버전마다 [릴리스 노트](https://github.com/spring-projects/spring-boot/wiki)가 있다.

## 참고한 문서

- 문서 순서, `profiles.include`, 프로필 그룹: [설정 파일 이전 안내](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-Config-Data-Migration-Guide)
- Vintage 엔진 제거: [2.4 릴리스 노트](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.4-Release-Notes)
- 두 개로 나오는 빌드 파일, `data.sql` 실행 시점, 오류 응답의 `message`: [2.5 릴리스 노트](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.5-Release-Notes)
- 순환 참조, 경로 비교 방식, Springfox와 Actuator: [2.6 릴리스 노트](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.6-Release-Notes)
- H2 2.1로 올라간 변화: [2.7 릴리스 노트](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.7-Release-Notes)
