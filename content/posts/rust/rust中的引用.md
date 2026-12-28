---
title: rust中的引用
date: 2026-12-28
weight: 30
draft: false
---
### 引用是什么？

rust中的引用像指针，Rust 保证，在引用的整个生命周期内，它始终指向某个特定类型的有效值。  
而且引用一个变量的值不会取得他的所有权，这意味着引用得到值的变量停止时，不会清除原来值的内存占用。  
下列例子可以说明rust的引用：

```rust
fn main() { 
	let s1 = String::from("hello"); 
	let len = calculate_length(&s1); 
	println!("The length of '{s1}' is {len}."); 
}
 fn calculate_length(s: &String) -> usize { 
	 s.len() 
 }

```

![引用 s 只保存一个指向 s1 的指针。栈上的 s1 又通过自己的指针指向堆上的字符串数据。](https://kaisery.github.io/trpl-zh-cn/img/trpl04-06.svg)

在[所有权](所有权)中，我们知道一个变量存储的内容分为两种，一种是整型这样的数据类型，他们通过栈存储分配的内存空间，另一种是string这样的类型，他们的栈存储的是指向堆分配的内存的指针，长度和大小。  
引用（Reference）通过保存被借用的值所在的内存地址，实现对该值的间接访问，同时不取得该值的所有权。  
对于整型等直接存储数据的类型，可以通过引用访问其数据。  
对于 String 等内部包含堆内存指针的类型，可以通过引用访问其对象，再通过对象内部的指针访问堆上的数据。

### 可变引用

Rust 中使用 `&mut` 创建可变引用，使用 `*` 解引用来访问和修改目标值。

```rust
fn main() {
    let mut x = 10;
    let r = &mut x;

    *r = 20;

    println!("{}", x); // 20
}

```

其中：

- `let mut x`：声明一个可变变量。
- `&mut x`：对 `x` 创建可变引用。
- `r`：类型为 `&mut i32`，保存 `x` 的内存地址。
- `*r = 20`：通过地址访问并修改原始内存中的数据。

这种允许修改引用的原变量内存的操作是存在隐患的，比如 ：1.两个或更多指针同时访问同一数据；2.至少有一个指针被用来写入数据；这情况将导致**数据竞争**，会导致未定义行为，难以在运行时追踪，并且难以诊断和修复；

rust是怎么防止问题的？  
**变引用本身具有引入内存安全问题的可能性，Rust 通过借用规则限制了它的使用方式**

#### Rust 的核心借用规则：

对于同一个值，在同一时间的有效借用期间：

- 可以存在多个不可变引用（`&T`）。
- 只能存在一个可变引用（`&mut T`）。
- 可变引用与不可变引用不能同时有效。  
Pasted image 20261219151119.png

在带有指针的语言中，如果释放了一块内存，却保留了指向它的指针，就很容易错误地制造出一个**悬垂指针**（*dangling pointer*）：这个指针指向的内存位置可能已经被分配作其他用途。相比之下，在 Rust 中，编译器保证引用永远不会变成悬垂引用：如果你持有某些数据的引用，编译器会确保这些数据不会在它们的引用之前离开作用域。

```rust
fn main() { 
	let reference_to_nothing = dangle(); 
} 
fn dangle() -> &String { 
	let s = String::from("hello"); 
	&s 
}

```

这段代码将会报错：

```
$ cargo run Compiling ownership v0.1.0 (file:///projects/ownership) error[E0106]: missing lifetime specifier --> src/main.rs:5:16 | 5 | fn dangle() -> &String { | ^ expected named lifetime parameter | = help: this function's return type contains a borrowed value, but there is no value for it to be borrowed from help: consider using the `'static` lifetime, but this is uncommon unless you're returning a borrowed value from a `const` or a `static` | 5 | fn dangle() -> &'static String { | +++++++ help: instead, you are more likely to want to return an owned value | 5 - fn dangle() -> &String { 5 + fn dangle() -> String { | For more information about this error, try `rustc --explain E0106`. error: could not compile `ownership` (bin "ownership") due to 1 previous error

```

这里的解决方法是直接返回 `String`：

```rust
fn no_dangle() -> String {
    let s = String::from("hello");      
	s 
}

```

这样就没有任何错误了。所有权被移动出去，所以没有值被释放。

### 解引用：

在 C/C++ 语言中，有两个不同的运算符来调用方法：`.` 直接在对象上调用方法，而 `->` 在一个对象的指针上调用方法，这时需要先解引用（dereference）指针。换句话说，如果 `object` 是一个指针，那么 `object->something()` 就像 `(*object).something()` 一样。

Rust 并没有一个与 `->` 等效的运算符；相反，Rust 有一个叫 **自动引用和解引用**（*automatic referencing and dereferencing*）的功能。方法调用是 Rust 中少数几个拥有这种行为的地方。

它是这样工作的：当使用 `object.something()` 调用方法时，Rust 会自动为 `object` 添加 `&`、`&mut` 或 `*` 以便使 `object` 与方法签名匹配。也就是说，这些代码是等价的：

`p1.distance(&p2); (&p1).distance(&p2);`

第一种写法看起来简洁得多。这种自动引用之所以成立，是因为方法有一个明确的接收者，也就是 `self` 的类型。给定接收者和方法名，Rust 就能明确推断出该方法是只读（`&self`）、可变借用（`&mut self`）还是获取所有权（`self`）。事实上，Rust 对方法接收者的这种隐式借用，是所有权机制在实践中更易用的重要原因之一。

又比如：

```
let x = 10;
let reference = &x;

println!("{}", reference);   // Rust 会自动解引用，输出 10
println!("{}", *reference);  // 手动解引用，输出 10

```

可以理解为：

```
reference ─────► x=10

```

`reference` 保存的是 `x` 的地址，`*reference` 表示访问这个地址中的值 .
