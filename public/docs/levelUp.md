# Levelling Up

Upon levelling up, you always gain the two main resources: **Growth** and **Words**.
Words are valuable additions to your arsenal, providing you with new possibilities for abilities that you can use both in combat and out of it. These words are added to your main word list, allowing you to specialize in certain areas or develop a more well-rounded character.

On the other hand, **Growth** is a crucial resource that directly impacts your character's survival in the game. It increases your [**Health**](stats.md#health), [**Stamina**](stats.md#stamina), [**Defence**](stats.md#defence), and [**Regeneration Rate**](stats.md#regeneration), making you more durable and capable of enduring longer in battles. The amount of Growth you gain upon levelling up and its exchange rate to other stats are determined by your **Specie**. This means that each character has a unique progression path that reflects their backstory and characteristics.

Choosing how to allocate your Growth and Words is a strategic decision that requires careful consideration of your character's strengths and weaknesses. For example, if you are planning on taking a lot of damage, it might be wise to focus on increasing your [**Regeneration Rate**](stats.md#regeneration) to more efficiently recover lost health. Conversely, if your strategy involves dealing damage from a distance, you might prioritize [**Stamina**](stats.md#stamina) to allow for more mobility and damage.

### Example: Human Stats

#### Starting Stats
| Stat                          | Value                                                                 |
|-------------------------------|-----------------------------------------------------------------------|
| **Health** | {{Human.baseStats.health}} {{{stat.health}}} |
| **Stamina** | {{Human.baseStats.stamina}} {{{stat.stamina}}} |
| **Regeneration Rate** | {{Human.baseStats.regeneration}}/Day {{{stat.regeneration}}}|
| **Movement Speed** | {{Human.baseStats.speed}}m {{{stat.movementSpeed}}}|
| **Defence** | {{Human.baseStats.defense}} {{{stat.defence}}}|

#### Level Up Stats
| Growth Resource               | Exchange Rate                                                                                      |
|-------------------------------|----------------------------------------------------------------------------------------------------|
| **Growth** | Gain {{Human.levelStats.growthGain.amount}}{{{stat.growth}}} per level |
| **Health** | {{Human.levelStats.health.cost}} {{{stat.growth}}} → +{{Human.levelStats.health.amount}} {{{stat.health}}} |
| **Stamina** | {{Human.levelStats.stamina.cost}} {{{stat.growth}}} → +{{Human.levelStats.stamina.amount}} {{{stat.stamina}}} |
| **Regeneration** | {{Human.levelStats.regeneration.cost}} {{{stat.growth}}} → +{{Human.levelStats.regeneration.amount}} {{{stat.regeneration}}} |
| **Movement Speed** | {{Human.levelStats.speed.cost}} {{{stat.growth}}} → +{{Human.levelStats.speed.amount}}m {{{stat.movementSpeed}}} |
| **Defence** | {{Human.levelStats.defense.cost}} {{{stat.growth}}} → +{{Human.levelStats.defense.amount}} {{{stat.defence}}} |