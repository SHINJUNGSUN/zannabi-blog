---
title: '복사한 리스트가 왜 같이 바뀔까: 얕은 복사, 깊은 복사, 방어적 복사'
description: 'new ArrayList로 복사한 리스트에서도 안에 든 객체의 값은 원본과 함께 바뀐다. JDK 17에서 복사 방법 여섯 가지를 비교하고, 방어적 복사에서 검사와 복사의 순서를 바꾸면 잘못된 값이 얼마나 통과하는지 쟀다.'
pubDate: '2022-03-01'
category: '테크'
subcategory: 'Java'
tags: ['Java', 'Collection']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: '방어적 복사'
draft: false
publishAt: '2026-12-27'
---

> 얕은 복사와 깊은 복사는 어떻게 다르고, 방어적 복사는 언제 필요할까?

리스트를 `new ArrayList<>(list)`로 복사하면 원본과 떨어진 새 리스트가 생긴다. 그런데 원본에 든 객체의 값을 바꾸면 복사본에서도 바뀐 값이 나온다. JDK 17에서 복사 방법마다 무엇이 따로 생기고 무엇을 함께 쓰는지 확인했다.

## 여섯 가지로 복사해 보기

이름과 가격을 가진 `Item` 두 개를 리스트에 담고 여러 방법으로 복사했다. 그다음 원본에서 책의 가격을 999로 바꾸고 컵을 하나 더 넣었다.

```java
List<Item> origin = new ArrayList<>(List.of(new Item("책", 100), new Item("펜", 10)));
// 여기서 copy를 만든다
origin.get(0).price = 999;
origin.add(new Item("컵", 50));
```

| 복사 방법 | 복사본에 남은 것 | 컵 추가 | 가격 변경 |
| --- | --- | --- | --- |
| `copy = origin` | 책 999, 펜 10, 컵 50 | 보인다 | 보인다 |
| `Collections.unmodifiableList(origin)` | 책 999, 펜 10, 컵 50 | 보인다 | 보인다 |
| `new ArrayList<>(origin)` | 책 999, 펜 10 | 안 보인다 | 보인다 |
| `origin.clone()` | 책 999, 펜 10 | 안 보인다 | 보인다 |
| `List.copyOf(origin)` | 책 999, 펜 10 | 안 보인다 | 보인다 |
| `origin.stream().map(Item::new).toList()` | 책 100, 펜 10 | 안 보인다 | 안 보인다 |

대입하면 같은 리스트를 가리키는 변수만 하나 늘어난다. `unmodifiableList`는 원본을 감싸 이쪽에서 고치지 못하게 막는다. 복사하지 않으므로 원본이 바뀌면 그대로 비친다.

`new ArrayList`, `clone`, `List.copyOf`는 얕은 복사다. 리스트는 새로 생기지만 그 안에는 원본과 같은 객체의 참조가 들어간다. 마지막 줄은 `Item`까지 하나씩 새로 만드는 깊은 복사다. `Item::new`는 다른 `Item`을 받아 이름과 가격을 옮겨 담는 복사 생성자다.

![얕은 복사와 깊은 복사 그림. 원본 리스트와 얕은 복사 리스트는 같은 책 객체와 펜 객체를 함께 가리킨다. 깊은 복사 리스트는 따로 만든 책 객체와 펜 객체를 가리킨다.](/posts/defensive-copy/copy.webp)

2차원 배열의 `clone()`도 얕은 복사다. `{{1, 2}, {3, 4}}`를 복사한 뒤 원본에서 `g[0][0] = 9`와 `g[1] = new int[]{7, 7}`을 실행하자 복사본은 `[[9, 2], [3, 4]]`가 됐다. 바깥 배열은 따로 생겼지만 안쪽 배열은 함께 쓰기 때문이다.

안에 든 것이 [String처럼 불변](/blog/string-immutable)이면 함께 써도 바뀔 일이 없으니 얕은 복사로 충분하다.

## 생성자에서 검사해도 뚫린다

복사를 빠뜨리면 객체가 지키려던 규칙이 깨진다. 아래 `Order`는 상품이 하나도 없는 주문을 생성자에서 막는다.

```java
class Order {
    private final List<Item> items;

    Order(List<Item> items) {
        if (items.isEmpty()) throw new IllegalArgumentException("상품이 없다");
        this.items = items;
    }

    List<Item> items() { return items; }
}
```

```java
Order order = new Order(cart);
cart.clear();            // 넘긴 쪽에서 비운다

order.items().clear();   // 꺼낸 쪽에서 비운다
```

둘 중 한 줄만 실행해도 `order.items()`는 `[]`가 됐다. 필드가 `private final`이어도 막지 못한다. 넘긴 쪽과 꺼낸 쪽이 `Order`와 같은 리스트를 들고 있기 때문이다.

그래서 값을 받을 때와 내줄 때 복사해 바깥과 연결을 끊는다. 이것을 방어적 복사라고 한다.

```java
SafeOrder(List<Item> items) {
    this.items = items.stream().map(Item::new).toList();
    if (this.items.isEmpty()) throw new IllegalArgumentException("상품이 없다");
}

List<Item> items() { return items.stream().map(Item::new).toList(); }
```

넘긴 리스트의 가격을 바꾸고 비운 다음, 꺼낸 리스트의 가격까지 바꿔도 주문에는 `[책=100, 펜=10]`이 남았다. 꺼낸 리스트에 `clear()`를 부르면 `UnsupportedOperationException`이 난다.

`Item`은 가격을 바꿀 수 있는 객체라 `List.copyOf`만으로는 부족하다. 원본에서 가격을 -5로 바꾸자 `List.copyOf`로 만든 리스트에도 `책=-5`가 나왔다.

## 복사하고 나서 검사한다

`SafeOrder`는 복사를 먼저 하고 복사본을 검사한다. 검사를 먼저 하면 검사와 복사 사이에 다른 스레드가 원본을 바꿀 수 있다. 시작이 끝보다 크면 안 되는 범위를 두 가지 순서로 만들어 비교했다.

```java
record CheckFirst(int[] range) {
    CheckFirst {
        if (range[0] > range[1]) throw new IllegalArgumentException();
        range = range.clone();
    }
}

record CopyFirst(int[] range) {
    CopyFirst {
        range = range.clone();
        if (range[0] > range[1]) throw new IllegalArgumentException();
    }
}
```

다른 스레드가 `{1, 5}`와 `{1, 0}`을 계속 오가게 해 두고 500만 번씩 만들었다. 매번 470만~490만 개가 검사를 통과했고, 그 가운데 잘못된 범위를 셌다.

| 실행 | 검사 먼저 | 복사 먼저 |
| --- | --- | --- |
| 1회 | 112,540개 | 0개 |
| 2회 | 113,815개 | 0개 |
| 3회 | 33,355개 | 0개 |

일부러 쉬지 않고 바꾼 상황이라 실제 서비스에서 이 비율로 생기지는 않는다. 복사를 먼저 하면 다른 스레드가 복사본을 볼 수 없어서 검사한 값이 그대로 남는다.

## 복사를 줄이는 방법

`SafeOrder`는 상품 목록을 꺼낼 때마다 `Item`을 전부 새로 만든다. 목록이 길고 자주 꺼내면 부담이 된다. `Item`을 바꿀 수 없게 만들면 이 복사가 필요 없다.

```java
record Item(String name, int price) {}

Order(List<Item> items) {
    this.items = List.copyOf(items);
    if (this.items.isEmpty()) throw new IllegalArgumentException("상품이 없다");
}

List<Item> items() { return items; }
```

리스트도 상품도 바뀌지 않으니 꺼낼 때는 그대로 돌려줘도 된다. `List.copyOf`는 `List.of`로 만든 불변 리스트를 받자 새로 복사하지 않고 같은 객체를 돌려줬다.

## 정리

| 구분 | 새로 생기는 것 | 원본과 함께 쓰는 것 |
| --- | --- | --- |
| 대입, `unmodifiableList` | 변수나 감싸는 객체 | 리스트와 안에 든 객체 |
| 얕은 복사 | 리스트 | 안에 든 객체 |
| 깊은 복사 | 리스트와 안에 든 객체 | 없음 |

1. `new ArrayList<>(list)`, `clone()`, `List.copyOf`는 모두 얕은 복사다. 안에 든 객체가 바뀔 수 있으면 그 객체도 복사해야 한다.
2. 객체가 지켜야 할 규칙이 있으면 받을 때와 내줄 때 모두 복사하고, 받을 때는 복사한 뒤에 검사한다.
3. 안에 든 객체를 불변으로 만들면 받을 때 `List.copyOf` 한 번으로 끝난다.

## 참고한 문서

- 원본을 감싸기만 하는 `unmodifiableList`: [`Collections` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Collections.html#unmodifiableList%28java.util.List%29)
- `List.copyOf`가 만드는 바꿀 수 없는 리스트: [`List` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/List.html)
- `ArrayList.clone()`이 얕은 복사라는 설명: [`ArrayList` 문서](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/ArrayList.html)
- 받을 때와 내줄 때 복사하고, 복사한 뒤 검사하라는 권고: [자바 보안 코딩 지침 6-2](https://www.oracle.com/java/technologies/javase/seccodeguide.html#6-2)
