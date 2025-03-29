## Some unmentioned Markdown file

hummm
### Example: Human Stats

#### Starting Stats
<table>
  <thead>
    <tr>
      <th style="text-align: center;">Stat</th>
      <th style="text-align: center;">Value</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align: center;"><strong>Health</strong></td>
      <td style="text-align: center;">{{Human.baseStats.health}} {{{stat.health}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Stamina</strong></td>
      <td style="text-align: center;">{{Human.baseStats.stamina}} {{{stat.stamina}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Regeneration Rate</strong></td>
      <td style="text-align: center;">{{Human.baseStats.regeneration}}/Day {{{stat.regeneration}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Movement Speed</strong></td>
      <td style="text-align: center;">{{Human.baseStats.speed}}m {{{stat.movementSpeed}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Defence</strong></td>
      <td style="text-align: center;">{{Human.baseStats.defense}} {{{stat.defence}}}</td>
    </tr>
  </tbody>
</table>

#### Level Up Stats
<table>
  <thead>
    <tr>
      <th style="text-align: center;">Growth Resource</th>
      <th style="text-align: center;">Exchange Rate</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align: center;"><strong>Growth</strong></td>
      <td style="text-align: center;">Gain {{Human.levelStats.growthGain.amount}}{{{stat.growth}}} per level</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Health</strong></td>
      <td style="text-align: center;">{{Human.levelStats.health.cost}} {{{stat.growth}}} → +{{Human.levelStats.health.amount}} {{{stat.health}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Stamina</strong></td>
      <td style="text-align: center;">{{Human.levelStats.stamina.cost}} {{{stat.growth}}} → +{{Human.levelStats.stamina.amount}} {{{stat.stamina}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Regeneration</strong></td>
      <td style="text-align: center;">{{Human.levelStats.regeneration.cost}} {{{stat.growth}}} → +{{Human.levelStats.regeneration.amount}} {{{stat.regeneration}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Movement Speed</strong></td>
      <td style="text-align: center;">{{Human.levelStats.speed.cost}} {{{stat.growth}}} → +{{Human.levelStats.speed.amount}}m {{{stat.movementSpeed}}}</td>
    </tr>
    <tr>
      <td style="text-align: center;"><strong>Defence</strong></td>
      <td style="text-align: center;">{{Human.levelStats.defense.cost}} {{{stat.growth}}} → +{{Human.levelStats.defense.amount}} {{{stat.defence}}}</td>
    </tr>
  </tbody>
</table>