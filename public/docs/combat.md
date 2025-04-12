# Combat

Words of power can also be used in combat to create spells or enhance physical abilities.

To get a general understanding of combat, we will start with an example of a combat scenario. Some bits will require explanation, which will come later on in the combat section.

---

### Example: Player Attacking Guard

- **Player:** Rolls D100 resulting in 74 for initiative.
- **Guard:** Rolls D100 resulting in 25 for initiative.
- **The Guard starts:**
  - **Guard:** Attacks player with their spear attack.
  - **Guard:** Rolls D100+30 resulting in 96 to hit.
  - **96 is higher than their 40 defence, so it hits.**
  - **Guard:** Rolls 3D8 resulting in 12 damage.
  - **Player has 1 Health left.**
  - **Player:** Casts an improvised spell *Sly Forget* to try and escape.
  - **Player:** Spends 4 stamina to cast it; they have 1 left.
  - **GM:** OK, roll over 75 for it to work.
  - **Player:** Rolls 79 on D100.
  - **Player:** The guard forgets me for a second, and I escape.

---

### Player (Level 1) Stats in Example

| Stat     | Value       |
|----------|-------------|
| Health   | {{Human.baseStats.health}}|
| Stamina  | {{Human.baseStats.stamina}}|
| Defence  | {{Human.baseStats.defense}}|

---

### Guard Stats in Example

| Stat     | Value |
|----------|-------|
| Health   | 18/18 |
| Stamina  | 10/10 |
| Defence  | 85    |

---

## Combat Order

In combat, players and opponents roll to determine the order in which they will take their turns. This roll is made using a 1d100, with the lowest result going first.

---

## Common Actions

Common actions are ones that everyone has access to, regardless of specialization. They consist of two subcategories: free and stamina actions.

### Free Actions

You can do any of these actions per turn without affecting stamina or the number of actions.

- **{{freeAction1Name}}:** {{freeAction1Description}}
- **{{freeAction2Name}}:** {{freeAction2Description}}
- **{{freeAction3Name}}:** {{freeAction3Description}}
- **{{freeAction4Name}}:** {{freeAction4Description}}
- **{{freeAction5Name}}:** {{freeAction5Description}}

### Stamina Actions

These actions affect your stamina pool in some way, and you can only do one per action you have available.

## Stamina Actions

- **{{staminaAction1Name}}**  
  {{staminaAction1Description}}, {{staminaAction1Cost}} Stamina cost.

- **{{staminaAction2Name}}**  
  {{staminaAction2Description}}.

- **{{staminaAction3Name}}**  
  {{staminaAction3Description}}.

- **{{staminaAction4Name}}**  
  {{staminaAction4Description}}, {{staminaAction4Cost}} Stamina cost.

- **{{attackAction1Name}}**  
  d100 {{attackAction1Hit}} to Hit and {{attackAction1Damage}} Damage, {{attackAction1Cost}} Stamina cost.

- **{{attackAction2Name}}**  
  d100 {{attackAction2Hit}} to Hit and {{attackAction2Damage}} Damage, {{attackAction2Cost}} Stamina cost.

- **{{attackAction3Name}}**  
  d100 {{attackAction3Hit}} to Hit and {{attackAction3Damage}} Damage, {{attackAction3Cost}} Stamina cost[^2].

---

[^1]: Cannot exceed character's maximum stamina.  
[^2]: Depending on the weapon type.  
[^3]: Only available if the previous turn was spent on **Catch your breath**.

### Running Combat
There are two main ways of running combat in TTRPGs: using miniatures or tokens on a surface to represent yourself and your enemies, or using the theatre of the mind. The "theatre of the mind" means imagining the combat and keeping track of everything in your head.

#### Theatre of the Mind

In this system, distances for abilities and movement are given in meters, but this does not translate well into the theatre of the mind. If you run your game in the theatre of the mind, use these scales:

- **Melee:** When you are in direct contact with your opponent. (Under 1 meter)
- **Close:** When you are within a few steps of your opponent. (1-5 meters)
- **Medium:** When you are within a few seconds of running. (6-25 meters)
- **Long:** When you are within a minute of running. (26-100 meters)
- **Extreme:** When you are within a few minutes of running. (101+ meters)

For the sake of creating abilities using the tables in the "Combat Ability " section, you should pick a range value that is close to the middle of the distance you want.

> If you want to create a spell that has a movement ability with **long** range, you should pick a range value from the tables **close to 60**.

#### Miniatures

If you are using miniatures or tokens, you can use a ruler to measure the distances. Using 2cm on a ruler as 1m in-game is a good scale for 28mm miniatures scale.

---

## Special Combat Abilities

Special combat abilities are ones that utilize your words of power. They might not be unique to one individual though. A clan of water sprites might all know the same water spells, for example.

### Example Combat Abilities and the Words They Are Made Up Of

- **Fireball:** This creates a powerful ball of fire that can be hurled at a target.  
  Words: _Fire Strong Ball_
- **Ice Spike:** This creates a spike of ice that impales a target.  
  Words: _Ice Moderate Spike Ice_
- **Wind Slash:** This creates a cutting blade of wind that can slice through a target.  
  Words: _Glade Moderate Slash Wind_
- **Precision Strike:** A well-aimed attack that deals extra damage to a specific body part.  
  Words: _Extra Specific Damage_
- **Taunt:** A verbal insult that provokes an opponent into attacking recklessly.  
  Words: _Sly Verbal Provoke Short_
- **Decapitating Strike:** A deadly blow aimed at an opponent's neck, intended to sever their head.  
  Words: _Deadly Slash Damage_
- **Take-down:** A grapple or tackle aimed at bringing an opponent to the ground and neutralizing their effectiveness.  
  Words: _Agile Grapple Neutralize Medium_

### Making Special Combat Abilities 
Combat abilities differ from standard word spells due to their requirement for prior preparation and training to execute flawlessly amidst battle. To create a combat ability, you will require a stamina cost for your ability, a hit modifier (if it targets an enemy), and a final stamina cost. Begin by looking over your word list and conceptualizing a broad, initial idea. Then refer to the options avaliable in the 3 categories. The cagegories are Damage, Movement and Effect. Damage options are used to make abilities that damage one someone or a group. The Effect options mainly consist of status effects, and the movement options can be used to move yourself or a group. Each of the categories have different options that cost different ammounts of stamina with the base option usually costing 0. 

You can pick options from more than one of the categories but for each aditional category the prices doubles, so first 2x and then 3x. Additionally the minimum price for options jumps from 0 to 1 and 2 stamina depending on how many categories you have picked.

### Final Stamina Cost

The actual stamina cost is the cost sum from the tables above minus your channelling stone modifier.

### Calculate Chance of Success

If an ability targets an unwilling target, then you have to roll to see if it works. You roll a d100 + the hit modifier against the target's defense stat. The hit modifier is determined using this formula:

>> Hit Modifier = (Level − Stamina Cost) × 3

> **Note**: The result is rounded up.

## Channeling Stone Modifiers

Which tier you are able to use is based on your level. The stone modifier lowers stamina cost which in turn helps with improving the hit modifier.

| Character Level | Modifier | Best Stone Colour       |
|-----------------|----------|-------------------------|
| 1-2            | 0        | **White**               |
| 3-4            | 3        | **Pink**                |
| 5-6            | 6        | **Red**                 |
| 7-8            | 9        | **Orange**              |
| 9-10           | 12       | **Yellow**              |
| 11-13          | 15       | **Green**               |
| 14-16          | 18       | **Blue**                |
| 17-19          | 20       | **Violet**              |
| 20+            | 30 or 1/2| **Black**               |

> **Note**: The lowest stamina cost possible is 1, even if the final cost is.


## Examples

### **Frightful Knife Throw**

In this example, we will have a level 2 character using a **White Channelling Stone**.

**Frightful Knife Throw** might look something like this:

- d4 Damage (0 cost) + 1× multiplier (0 cost) + Single target (0 cost) + 3m Range (2 cost) + Frightened (0+1 cost) + 3 rounds (2+1 cost) = 6 original stamina cost to cast 1d4 at a 3m range with 3
rounds of Frightened.

The final stamina cost for a level 1 character using a white stone would be:

6 − 0 (White Stone modifier) = 6 Stamina

The ability modifier to hit for a level 3 character using a pink stone would be:

The final equation then looks like this (2−6)/2+0 = −2

Meaning that you roll a d20−2 against your target's defences.

---

### **Basic Fireball**

In this example, we will have a level 3 character using a **Pink Channelling Stone**.

A **fireball** might look something like this:

- d6 Damage (1 cost) + 3× multiplier (5 cost) + 15m diameter (5 cost) + 10m Range (4 cost) = 15 original stamina cost to cast 3d6 in a 15m diameter.

The final stamina cost for a level 3 character using a pink stone would be:

15 − 3 (Pink Stone modifier) = 12 Stamina

The ability modifier to hit for a level 3 character using a pink stone would be:

(3 − 12)/2 + 3 = −1:5 ≈ −1*
*Rounded up

Meaning that you roll a d20 - 1 against your target's defenses. With AOE spells that hit less than 10 targets, you roll once per target; if it is more than 10, you roll once and that counts for everyone.

---

### Improving Combat Abilities

When you initially conceive of an ability, it may not be very potent, as you will need to spend time and effort practising and mastering it in actual combat situations. However, as you become more proficient with the ability and use it more frequently, it can grow stronger and more effective. When you first come up with an ability, you will mainly base its effects and cost on the tables and formulas described before. When you keep using the same ability consistently for multiple sessions, you may ask your GM to help you improve it. Improvements may come as a lower cost, higher ability modifier, or extra effects.

---

### Improvised Spells

Having all these words in your word lists, it is natural that you think of impromptu uses for new combinations of your words. In such cases, you explain which words you use and the desired effect. If the DM approves, they will give you a likelihood of it working in the form of a percentage. If it is used in combat, it will also have a high stamina cost (usually 6+).

---

### Damage

During combat, the primary target for damage is a character's health. However, there are attacks that can target stamina. If the stamina is drained, any excess damage is carried over to health damage.

---

### Healing

Healing is a crucial part of maintaining your overall health and well-being. Natural healing, while slow, is a reliable way to heal injuries. If you ignore your injuries, your body will slowly regenerate at your base Regeneration rate every day. However, if you take the time to rest, you can speed up the healing process. Resting for a day allows you to heal 1.5x your Regeneration rate. If you have someone proficient to tend to your injuries, your healing rate can increase to 2-4 times your base rate, depending on their skill level.

While natural healing is the most common method, magical healing can also be a powerful tool in recovery. However, it is a rare and complicated skill that requires specialized knowledge. For more information on magical healing, please refer to the **Healing Magic** page (TODO: Add page number).

---

### Stamina

Staying active during combat depletes one's stamina, leading to fatigue over time. To replenish lost energy, taking a turn to rest and recover is essential. By standing still for a turn and using the **catch your breath action**, individuals can restore up to one-fourth of their maximum stamina (minimum of 3). While some may find unique methods to maintain their endurance, pausing to catch one's breath remains the most reliable option.

---

### Actions

The number of actions you can do in a turn is decided by the amount of stamina you have **at the start of your turn**. You, of course, need enough stamina to do all your desired actions. Dropping to 0 stamina forces you to take the **"Catch your breath" action**.

| **Actions** | **Stamina** |
|-------------|-------------|
| 0           | {{action0Stamina}} |
| 1           | {{action1Stamina}} |
| 2           | {{action2Stamina}} |
| 3           | {{action3Stamina}} |
| 4           | {{action4Stamina}} |
| 5           | {{action5Stamina}} |
| 6           | {{action6Stamina}} |

---

### Death

When you take damage, subtract the damage from your health. If your health reaches 0, you become unconscious. If you take further damage while unconscious, you die. During each turn in combat that you are unconscious, roll a d10. If you roll your regeneration rate or lower, you become stable and are safe from bleeding out. After becoming stable, if you roll your regeneration rate or lower two more times, you will regain consciousness with 1 health and 1/4 of your maximum stamina. However, if you fail to become stable on your first 10 rolls, you die.