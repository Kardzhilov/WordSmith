# WordSmith Rules

## How to play?

To get started, you should read the basics page. It will give you a understanding of the core mechanics.


## Footnote example
Example of footnote linking to the rolls page. [^1] linking to a part on the rolls page [^2]

Can also make footnotes like this^[but then the footnote can only be text]

[^1]: [The Rolls](rolls)
[^2]: [Criticals](rolls?id=criticals)


## Tabs example
<!-- tabs:start -->

#### **English**

Hello!

#### **French**

Bonjour!

#### **Italian**

Ciao!

<!-- tabs:end -->


<!-- tabs:start -->

#### **Tab A**

This is some textA.

<!-- tabs:start -->

#### **Nested Tab 1**

Nested Text 1

#### **Nested Tab 2**

Nested Text 2

<!-- tabs:end -->

#### **Tab B**

This is some textB.

<!-- tabs:end -->

## Alert examples

> [!NOTE]
> An alert of type 'note' using global style 'callout'.

> [!TIP]
> An alert of type 'tip' using global style 'callout'.

> [!WARNING]
> An alert of type 'warning' using global style 'callout'.

> [!ATTENTION]
> An alert of type 'attention' using global style 'callout'.

> [!TIP|style:flat|label:My own heading|iconVisibility:hidden]
> An alert of type 'tip' using alert specific style 'flat' which overrides global style 'callout'.
> In addition, this alert uses an own heading and hides specific icon.