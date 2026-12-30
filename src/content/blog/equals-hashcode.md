---
title: 'equals와 hashCode는 왜 같이 재정의할까: HashSet에서 같은 객체가 두 번 들어간 이유'
description: 'equals만 재정의하면 같은 값의 객체가 HashSet에 두 번 들어가고, 넣은 뒤 필드를 바꾸면 찾지도 지우지도 못한다. hashCode가 모두 같으면 결과는 맞아도 HashMap에 5만 개를 넣고 찾는 데 27초가 걸린다. JDK 17에서 직접 돌려 확인했다.'
pubDate: '2021-12-21'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'Collection']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'equals · hashCode'
draft: false
publishAt: '2026-12-22'
---

> equals와 hashCode는 왜 함께 재정의해야 할까?

"equals를 재정의하면 hashCode도 재정의해야 한다"는 규칙은 대부분 외우고 있다. 그런데 하나만 재정의하면 정확히 무엇이 깨지는지는 막연하다. JDK 17에서 작은 예제를 돌려 보고 답을 적는다.

## equals만 재정의하면 같은 값이 두 번 들어간다

`id`가 같으면 같은 회원으로 보도록 `equals`만 재정의한 클래스를 만들었다.

```java
static class OnlyEquals {
    final String id;
    OnlyEquals(String id) { this.id = id; }

    @Override
    public boolean equals(Object o) {
        return o instanceof OnlyEquals other && id.equals(other.id);
    }
}
```

같은 `id`로 객체 두 개를 만들어 `HashSet`과 `ArrayList`에 넣어 봤다.

```text
equals만: a.equals(b) = true
equals만: hashCode 951007336 / 2001049719
equals만: set.contains(b) = false
equals만: add(b) 뒤 size = 2
equals만: list.contains(b) = true
```

`a.equals(b)`는 `true`인데 `HashSet`은 `b`가 없다고 답하고, `b`를 넣자 크기가 2가 됐다. 같은 값이 두 번 들어간 것이다. 반면 `ArrayList`는 `b`를 찾았다.

차이는 찾는 방법에 있다. `ArrayList.contains`는 원소를 처음부터 끝까지 `equals`로 비교한다. `HashSet`(안은 `HashMap`)은 먼저 `hashCode`로 들어갈 칸(버킷)을 정하고, 그 칸 안에서만 `equals`를 부른다. `hashCode`를 재정의하지 않으면 `Object`의 기본 구현이 객체마다 다른 값을 돌려준다. 위 결과에서도 951007336과 2001049719로 달랐다. 칸이 다르니 `equals`까지 가 보지도 못했다.

![HashMap이 키를 찾는 순서. 키의 hashCode로 버킷 번호를 정하고, 그 버킷 안의 노드들과 해시값을 먼저 비교한 뒤 같을 때만 equals를 부른다. hashCode가 다르면 다른 버킷으로 가서 equals가 불리지 않는다.](/posts/equals-hashcode/lookup.webp)

`hashCode`까지 재정의하면 결과가 바로잡힌다.

```java
@Override
public int hashCode() { return id.hashCode(); }
```

```text
둘 다: set.contains(d) = true
둘 다: add(d) 뒤 size = 1
```

`Object.hashCode`의 명세가 요구하는 것도 이것이다. `equals`로 같은 두 객체는 `hashCode`도 같아야 한다. 반대로 `hashCode`가 같다고 `equals`가 `true`일 필요는 없다. 서로 다른 객체가 같은 칸에 들어가는 충돌은 허용된다.

값만 담는 클래스라면 Java 16부터 정식 기능이 된 `record`가 두 메서드를 모든 필드 기준으로 만들어 준다.

```java
record Member(String id) {}
```

```text
record: equals = true, hashCode 같음 = true, Member[id=kim]
```

## 넣은 뒤 필드를 바꾸면 찾지도 지우지도 못한다

두 메서드를 제대로 재정의해도 깨지는 경우가 있다. `hashCode`에 쓰는 필드를 컬렉션에 넣은 뒤에 바꾸는 경우다.

```java
static class Point {
    int x, y;
    // equals와 hashCode는 x, y로 재정의했다. hashCode는 Objects.hash(x, y)
}

Set<Point> set = new HashSet<>();
Point p = new Point(1, 2);
set.add(p);
p.x = 10;
```

```text
contains(p) = false
contains(new (10,2)) = false
contains(new (1,2)) = false
remove(p) = false
size = 1, 안에 든 것 = [(10,2)]
다시 add(p) 뒤 size = 2, [(10,2), (10,2)]
```

`p`는 분명 집합 안에 있고 출력에도 `(10,2)`로 보인다. 그런데 어떤 방법으로도 찾을 수 없다. `p`는 `(1,2)`의 해시값으로 정한 칸에 들어 있는데, 지금 `p`의 해시값은 `(10,2)` 기준이라 다른 칸을 뒤진다. `new Point(1, 2)`로 찾으면 칸은 맞지만 `equals`에서 `x`가 달라 실패한다. 지울 수도 없으니 이 객체는 집합이 살아 있는 동안 계속 남는다. [GC 글](/blog/jvm-gc-reachability)에서 본 것처럼, 다시 쓰지 못해도 닿을 수 있으면 메모리에 남는다. 다시 넣으면 같은 객체가 두 번 들어간다.

해시 컬렉션의 키는 바뀌지 않는 값으로 만드는 편이 안전하다. 필드를 `final`로 두거나 `record`를 쓰면 이런 일이 생기지 않는다.

## hashCode가 모두 같으면 결과는 맞지만 느려진다

명세만 보면 모든 객체에 `42`를 돌려주는 `hashCode`도 규칙을 어기지 않는다. `equals`로 같은 객체끼리는 늘 같은 값을 돌려주기 때문이다. 결과도 틀리지 않는다. 대신 모든 키가 한 칸에 몰린다.

`id`를 그대로 해시값으로 쓰는 클래스와 늘 `42`를 돌려주는 클래스로 `HashMap`에 n개를 넣고 n번 찾는 시간을 쟀다. 세 번씩 돌렸다.

| n | id로 해시 | 늘 42 | 늘 42 + Comparable |
| --- | --- | --- | --- |
| 10,000 | 0~1ms | 602~618ms | 2~23ms |
| 50,000 | 1~6ms | 27,226~27,471ms | 10~86ms |

해시값이 모두 같으면 n이 5배가 될 때 시간이 약 45배 늘었다. 넣을 때마다, 찾을 때마다 한 칸에 쌓인 키를 하나씩 `equals`로 비교하니 전체 시간이 n의 제곱에 가깝게 는다.

세 번째 열은 해시값은 똑같이 `42`지만 키가 `Comparable`을 구현한 경우다. Java 8부터 `HashMap`은 한 칸에 노드가 8개를 넘고 전체 칸이 64개 이상이면 그 칸을 연결 리스트에서 레드-블랙 트리로 바꾼다. 트리 안에서 키의 순서를 정하는 데 `compareTo`를 쓰므로, 비교할 수 있는 키라면 한 칸에 다 몰려도 로그 시간에 찾는다. 비교할 수 없는 키는 트리로 바뀌어도 순서를 정할 기준이 없어 결국 노드를 거의 다 뒤진다. 두 번째 열이 그 경우다.

트리 변환이 나쁜 해시를 메워 주지는 못한다. 50,000개에서도 제대로 된 해시가 여전히 몇 배 빨랐다. 해시값은 필드를 고르게 섞어서 만들어야 한다. 직접 만들 때는 `Objects.hash(x, y)`처럼 표준 라이브러리에 맡기면 된다.

## 정리

| 상황 | 결과 |
| --- | --- |
| `equals`만 재정의 | 같은 값이 `HashSet`에 두 번 들어간다. `List`에서는 찾는다 |
| 둘 다 재정의 | 해시 컬렉션이 기대대로 동작한다 |
| 넣은 뒤 `hashCode` 필드 변경 | 찾지도 지우지도 못하고 메모리에 남는다 |
| `hashCode`가 모두 같음 | 결과는 맞지만 50,000개에서 27초가 걸렸다 |

1. 해시 컬렉션은 `hashCode`로 칸을 고른 뒤 그 칸에서만 `equals`를 부른다. 그래서 `equals`로 같은 객체는 `hashCode`도 같아야 한다.
2. 해시 컬렉션의 키로 쓰는 필드는 넣은 뒤 바꾸지 않는다. 불변으로 만드는 것이 가장 확실하다.
3. 값을 담는 클래스라면 `record`가 두 메서드를 맞게 만들어 준다.

## 참고한 문서

- `equals`가 같으면 `hashCode`도 같아야 한다는 규칙: [`Object.hashCode` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Object.html#hashCode%28%29)
- 집합에 넣은 객체를 바꿀 때의 주의: [`Set` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Set.html)
- 충돌이 많은 칸을 트리로 바꾸는 변화: [JEP 180](https://openjdk.org/jeps/180)
- 트리로 바꾸는 기준 8개와 64칸: [`HashMap` 소스](https://github.com/openjdk/jdk/blob/jdk-17-ga/src/java.base/share/classes/java/util/HashMap.java)
- `record`가 만들어 주는 메서드: [JEP 395](https://openjdk.org/jeps/395)
