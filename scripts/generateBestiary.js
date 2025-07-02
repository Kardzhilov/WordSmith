#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Paths
const MONSTERS_DIR = path.join(__dirname, 'src', 'data', 'monsters');
const DOCS_DIR = path.join(__dirname, 'public', 'docs');
const BESTIARY_DIR = path.join(DOCS_DIR, 'bestiary');

// Create bestiary directory if it doesn't exist
if (!fs.existsSync(BESTIARY_DIR)) {
    fs.mkdirSync(BESTIARY_DIR, { recursive: true });
}

// Function to calculate threat level (copied from Monster.ts)
function calculateThreatLevel(monster) {
    const healthWeight = 0.3;
    const defenseWeight = 0.2;
    const actionsWeight = 0.15;
    const speedWeight = 0.1;
    const attacksWeight = 0.15;
    const specialAbilitiesWeight = 0.1;
    
    let baseThreat = 
        (monster.health * healthWeight) +
        (monster.defense * defenseWeight) +
        (monster.actions * actionsWeight) +
        (monster.speed * speedWeight * 0.1);
    
    const attackThreat = monster.attacks.reduce((total, attack) => {
        return total + (attack.exertion * 2);
    }, 0);
    baseThreat += attackThreat * attacksWeight;
    
    const specialAbilitiesThreat = (monster.specialAbilities?.length || 0) * 2;
    baseThreat += specialAbilitiesThreat * specialAbilitiesWeight;
    
    const sizeModifiers = {
        "Tiny": 0.5,
        "Small": 0.8,
        "Average": 1.0,
        "Large": 1.3,
        "Huge": 1.6,
        "Colossal": 2.0
    };
    baseThreat *= sizeModifiers[monster.size];
    
    const rankModifiers = {
        "F": 0.5,
        "E": 1.0,
        "D": 1.5,
        "C": 2.0,
        "B": 3.0,
        "A": 4.0,
        "S": 5.0
    };
    baseThreat *= rankModifiers[monster.rank];
    
    return Math.max(1, Math.round(baseThreat));
}

// Function to convert monster JSON to markdown
function monsterToMarkdown(monster, filename) {
    const threatLevel = calculateThreatLevel(monster);
    
    let markdown = `# ${monster.name}\n\n`;
    
    // Basic info table
    markdown += `## Basic Information\n\n`;
    markdown += `| Attribute | Value |\n`;
    markdown += `|-----------|-------|\n`;
    markdown += `| **Size** | ${monster.size} |\n`;
    markdown += `| **Type** | ${monster.type.join(', ')} |\n`;
    markdown += `| **Rank** | ${monster.rank} |\n`;
    markdown += `| **Attitude** | ${monster.attitude} |\n`;
    markdown += `| **Threat Level** | ${threatLevel} *(calculated)* |\n\n`;
    
    // Description
    markdown += `## Description\n\n`;
    markdown += `${monster.description}\n\n`;
    
    // Stats table
    markdown += `## Statistics\n\n`;
    markdown += `| Stat | Value |\n`;
    markdown += `|------|-------|\n`;
    markdown += `| **Health** | ${monster.health} |\n`;
    markdown += `| **Defense** | ${monster.defense} |\n`;
    markdown += `| **Actions** | ${monster.actions} |\n`;
    markdown += `| **Speed** | ${monster.speed} |\n`;
    markdown += `| **Rest Check** | ${monster.restCheck} |\n\n`;
    
    // Movement types
    if (monster.movement_types && monster.movement_types.length > 0) {
        markdown += `**Movement Types:** ${monster.movement_types.join(', ')}\n\n`;
    }
    
    // Attacks
    if (monster.attacks && monster.attacks.length > 0) {
        markdown += `## Attacks\n\n`;
        monster.attacks.forEach(attack => {
            markdown += `### ${attack.name}\n\n`;
            markdown += `| Property | Value |\n`;
            markdown += `|----------|-------|\n`;
            markdown += `| **To Hit** | ${attack.toHit} |\n`;
            markdown += `| **Damage** | ${attack.damage} |\n`;
            markdown += `| **Range** | ${attack.range} |\n`;
            markdown += `| **Target** | ${attack.target} |\n`;
            markdown += `| **Exertion** | ${attack.exertion} |\n\n`;
        });
    }
    
    // Special Abilities
    if (monster.specialAbilities && monster.specialAbilities.length > 0) {
        markdown += `## Special Abilities\n\n`;
        monster.specialAbilities.forEach(ability => {
            markdown += `- **${ability.split(':')[0]}**`;
            if (ability.includes(':')) {
                markdown += `: ${ability.split(':').slice(1).join(':').trim()}`;
            }
            markdown += `\n`;
        });
        markdown += `\n`;
    }
    
    // Immunities
    if (monster.immunities && monster.immunities.length > 0) {
        markdown += `## Immunities\n\n`;
        monster.immunities.forEach(immunity => {
            markdown += `- ${immunity}\n`;
        });
        markdown += `\n`;
    }
    
    // Relations
    if (monster.relations && monster.relations.length > 0) {
        markdown += `## Relations\n\n`;
        monster.relations.forEach(relation => {
            markdown += `- ${relation}\n`;
        });
        markdown += `\n`;
    }
    
    // Footer with source info
    markdown += `---\n\n`;
    markdown += `*Generated from: \`${filename}\`*\n`;
    
    return markdown;
}

// Function to get all monster JSON files recursively
function getAllMonsterFiles(dir) {
    let files = [];
    
    if (!fs.existsSync(dir)) {
        console.log(`Warning: Monsters directory not found at ${dir}`);
        return files;
    }
    
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
            files = files.concat(getAllMonsterFiles(fullPath));
        } else if (item.endsWith('.json')) {
            files.push(fullPath);
        }
    }
    
    return files;
}

// Main generation function
function generateBestiary() {
    console.log('🐉 Generating bestiary...');
    
    const monsterFiles = getAllMonsterFiles(MONSTERS_DIR);
    console.log(`Found ${monsterFiles.length} monster files`);
    
    if (monsterFiles.length === 0) {
        console.log('No monster files found. Creating example structure...');
        return;
    }
    
    let monsters = [];
    
    // Load all monsters
    for (const file of monsterFiles) {
        try {
            const data = fs.readFileSync(file, 'utf8');
            const monster = JSON.parse(data);
            const relativePath = path.relative(MONSTERS_DIR, file);
            monsters.push({ ...monster, _sourceFile: relativePath });
        } catch (error) {
            console.error(`Error loading ${file}:`, error.message);
        }
    }
    
    // Sort monsters by rank, then by name
    const rankOrder = { 'F': 0, 'E': 1, 'D': 2, 'C': 3, 'B': 4, 'A': 5, 'S': 6 };
    monsters.sort((a, b) => {
        if (a.rank !== b.rank) {
            return rankOrder[a.rank] - rankOrder[b.rank];
        }
        return a.name.localeCompare(b.name);
    });
    
    // Group monsters by rank
    const monstersByRank = {};
    monsters.forEach(monster => {
        if (!monstersByRank[monster.rank]) {
            monstersByRank[monster.rank] = [];
        }
        monstersByRank[monster.rank].push(monster);
    });
    
    // Generate individual monster pages
    const generatedFiles = [];
    for (const monster of monsters) {
        const filename = `${monster.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
        const markdown = monsterToMarkdown(monster, monster._sourceFile);
        const outputPath = path.join(BESTIARY_DIR, filename);
        
        fs.writeFileSync(outputPath, markdown);
        generatedFiles.push(filename);
        console.log(`✓ Generated ${filename}`);
    }
    
    // Generate main bestiary index
    let indexMarkdown = `# Bestiary\n\n`;
    indexMarkdown += `Welcome to the WordSmith Bestiary! This section contains information about all creatures and monsters in the world.\n\n`;
    indexMarkdown += `*This bestiary is automatically generated from monster data files.*\n\n`;
    
    // Add monsters organized by rank
    for (const rank of ['F', 'E', 'D', 'C', 'B', 'A', 'S']) {
        if (monstersByRank[rank]) {
            indexMarkdown += `## Rank ${rank}\n\n`;
            monstersByRank[rank].forEach(monster => {
                const filename = `${monster.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
                const threatLevel = calculateThreatLevel(monster);
                indexMarkdown += `- [${monster.name}](bestiary/${filename}) *(${monster.size} ${monster.type.join('/')}, Threat: ${threatLevel})*\n`;
            });
            indexMarkdown += `\n`;
        }
    }
    
    fs.writeFileSync(path.join(DOCS_DIR, 'bestiary.md'), indexMarkdown);
    console.log(`✓ Generated bestiary index`);
    
    console.log(`🎉 Bestiary generation complete! Generated ${generatedFiles.length} creature pages.`);
}

// Run the generator
if (require.main === module) {
    generateBestiary();
}

module.exports = { generateBestiary };
