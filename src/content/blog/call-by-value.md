---
title: '자바는 객체도 값으로 넘길까: 두 변수를 맞바꾸지 못하는 이유'
description: '객체를 넘겨 필드를 바꾸면 밖에서도 바뀌는데, 두 객체를 맞바꾸는 swap은 되지 않는다. JDK 17에서 바이트코드로 무엇이 복사되는지 보고, 참조 전달을 지원하는 C#의 ref와 같은 코드로 비교했다.'
pubDate: '2022-02-15'
category: '테크'
subcategory: 'Java'
tags: ['Java']
image: '/posts/covers/java.webp'
alt: '크림색 바탕 아래로 갈색 물결과 반투명한 유리 조각이 겹쳐 있는 추상 그림'
coverLabel: 'java'
coverTitle: 'Call by Value'
draft: false
publishAt: '2026-12-26'
---

> 자바는 Call by Value일까, Call by Reference일까?

자바는 Call by Value라고 배운다. 그런데 메서드에 객체를 넘겨 필드를 바꾸면 밖에서도 바뀐 값이 보인다. 그래서 기본형은 값으로, 객체는 참조로 전달된다고 기억하기 쉽다. JDK 17에서 넘긴 객체의 내용을 바꾸는 경우와 매개변수에 다른 객체를 넣는 경우를 나눠 확인했다.

## 내용은 바뀌고 변수는 바뀌지 않는다

`x` 필드 하나만 가진 `Point`를 두 메서드에 차례로 넘겼다.

```java
static void move(Point p) {
    p.x = 100;
}

static void replace(Point p) {
    p = new Point(200);
    p.x = 300;
}

Point p = new Point(1);
move(p);
replace(p);
```

```text
move 뒤: Point(100)
replace 뒤: Point(100)
```

`move`가 바꾼 값은 밖에서도 보인다. `replace`는 `p`에 새 객체를 넣고 값까지 바꿨지만 밖의 `p`는 그대로다. 객체 자체가 복사됐다면 `move`의 결과도 보이지 않아야 하고, 변수 자체가 넘어갔다면 `replace` 뒤에 `Point(300)`이 나와야 한다.

## 복사되는 것은 참조다

`replace`를 `javap -c`로 풀면 이유가 보인다.

```text
static void replace(Pass$Point);
   0: new           #30     // class Pass$Point
   3: dup
   4: sipush        200
   7: invokespecial #35     // Method Pass$Point."<init>":(I)V
  10: astore_0
  11: aload_0
  12: sipush        300
  15: putfield      #29     // Field Pass$Point.x:I
  18: return
```

`astore_0`은 새 객체의 참조를 이 메서드의 0번 지역 변수에 저장한다. 매개변수 `p`가 그 0번 칸이다. 지역 변수는 메서드를 부를 때마다 따로 생기므로, 여기에 무엇을 넣어도 부른 쪽의 변수에는 닿지 않는다. 이어지는 `putfield`는 0번 칸이 가리키는 객체, 곧 방금 만든 `Point`의 필드를 바꾼다.

부르는 쪽도 기본형과 객체를 같은 방식으로 다룬다. 아래는 `main`에서 `plusOne(n)`과 `swap(a, b)`를 부르는 부분이다.

```text
   2: iload_1
   3: invokestatic  #61     // Method plusOne:(I)V

  36: aload_2
  37: aload_3
  38: invokestatic  #69     // Method swap:(LPass$Point;LPass$Point;)V
```

`iload`는 정수를, `aload`는 참조를 지역 변수에서 꺼내 스택에 올린다. 꺼낸 값의 종류만 다르고, 변수의 값을 복사해 넘긴다는 점은 같다. 객체 변수에는 객체를 가리키는 참조가 들어 있어서, 복사한 값으로도 같은 객체를 찾아간다. [자바 언어 명세 8.4.1](https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.4.1)도 메서드를 부르면 인자의 값으로 매개변수를 새로 만들어 초기화한다고 정하며, 기본형과 객체를 구분하지 않는다.

## swap으로 가려 보기

참조 전달이라면 메서드 안에서 두 변수를 맞바꾼 결과가 밖에서도 보여야 한다.

```java
static void swap(Point a, Point b) {
    Point tmp = a;
    a = b;
    b = tmp;
}
```

```text
swap 안: a = Point(2), b = Point(1)
swap 밖: a = Point(1), b = Point(2)
```

메서드 안에서는 바뀌었는데 밖은 그대로다. `swap`은 복사해 받은 변수 두 개를 맞바꿨다.

![swap이 끝나기 직전의 그림. main의 변수 a와 b는 힙의 Point(1)과 Point(2)를 그대로 가리킨다. swap의 변수 a와 b는 서로 엇갈려 a가 Point(2)를, b가 Point(1)을 가리킨다.](/posts/call-by-value/swap.webp)

C#은 기본이 값 전달이고, `ref`를 붙이면 참조 전달이 된다. 같은 코드를 두 가지로 돌렸다.

```c#
static void Swap(Point a, Point b) { var t = a; a = b; b = t; }
static void SwapRef(ref Point a, ref Point b) { var t = a; a = b; b = t; }
```

```text
Swap: a=1, b=2
SwapRef: a=2, b=1
```

`ref`가 없는 `Swap`은 자바와 결과가 같다. `ref`를 붙인 쪽은 밖의 `a`와 `b`까지 바뀌었다. 매개변수가 밖의 변수를 그대로 가리키는 이 방식이 Call by Reference이고, 자바에는 `ref`에 해당하는 문법이 없다.

## 헷갈리기 쉬운 코드

| 메서드 안의 코드 | 부르기 전 | 부른 뒤 |
| --- | --- | --- |
| `Integer n`에 `n++` | `1` | `1` |
| `String s`에 `s += " world"` | `hello` | `hello` |
| `list = new ArrayList<>()` | `[a, b]` | `[a, b]` |
| `list.clear()` | `[a, b]` | `[]` |
| `arr[0] = 9` | `[1, 2]` | `[9, 2]` |

`Integer`와 `String`은 객체인데도 기본형처럼 밖의 값이 그대로다. 둘 다 [불변](/blog/string-immutable)이라 `n++`와 `+=`가 새 객체를 만들어 매개변수에 다시 넣는다. 앞의 `replace`와 같은 경우다.

리스트에서는 실수하기 쉽다. 목록을 비우려고 `list = new ArrayList<>()`라고 쓰면 오류 없이 아무 일도 일어나지 않는다. 반대로 받은 리스트에 `clear()`를 부르면 부른 쪽이 계속 쓰려던 목록까지 비워진다.

`final`을 붙여도 내용이 바뀌는 것은 막지 못한다. `final Point p`로 받은 메서드에서 `p.x = 7`을 실행하자 밖에서도 `Point(7)`이 됐다. `final`은 매개변수에 다른 값을 다시 넣는 것만 막는다.

## 정리

| 메서드 안에서 한 일 | 밖에서 보이나 |
| --- | --- |
| 매개변수에 다른 값을 넣는다 (`p = ...`) | 보이지 않는다 |
| 받은 객체의 내용을 바꾼다 (`p.x = ...`) | 보인다 |

1. 자바는 기본형이든 객체든 변수의 값을 복사해 넘긴다. 객체 변수의 값은 참조이므로 복사되는 것도 참조다.
2. 메서드가 새 값을 만들었다면 매개변수에 넣지 말고 반환한다. 부른 쪽이 그 값을 받아 자기 변수에 넣어야 바뀐다.
3. 받은 객체의 내용을 바꾸면 부른 쪽도 영향을 받는다. 원본을 지켜야 하면 복사본을 만들어 바꾼다.

## 참고한 문서

- 인자의 값으로 매개변수를 만든다는 규칙: [자바 언어 명세 8.4.1](https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html#jls-8.4.1)
- 비교에 쓴 C#의 참조 전달: [C# `ref` 키워드](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/keywords/ref)
