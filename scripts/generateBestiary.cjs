#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Paths
const MONSTERS_DIR = path.join(process.cwd(), 'src', 'data', 'monsters');
const DOCS_DIR = path.join(process.cwd(), 'public', 'docs');
const BESTIARY_DIR = path.join(DOCS_DIR, 'bestiary');
const MAIN_SIDEBAR_PATH = path.join(DOCS_DIR, '_sidebar.md');

// Configuration for multiple sources
const MONSTER_SOURCES = [
    {
        name: 'Local Monsters',
        path: MONSTERS_DIR,
        priority: 1
    }
    // Add more sources here in the future, e.g.:
    // {
    //     name: 'Downloaded Bestiary',
    //     path: path.join(process.cwd(), 'downloads', 'monsters'),
    //     priority: 2
    // }
];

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
function monsterToMarkdown(monster, filename, sourceName = 'Unknown') {
    const threatLevel = calculateThreatLevel(monster);
    
    let markdown = `# ${monster.name}\n\n`;
    
    // Description
    markdown += `${monster.description}\n\n`;
    
    // Start main tabs
    markdown += `<!-- tabs:start -->\n\n`;
    
    // Basic Information tab
    markdown += `#### **Basic Information**\n\n`;
    markdown += `| Attribute | Value |\n`;
    markdown += `|-----------|-------|\n`;
    markdown += `| **Size** | ${monster.size} |\n`;
    markdown += `| **Type** | ${monster.type.join(', ')} |\n`;
    markdown += `| **Rank** | ${monster.rank} |\n`;
    markdown += `| **Attitude** | ${monster.attitude} |\n`;
    markdown += `| **Threat Level** | ${threatLevel} *(calculated)* |\n\n`;
    
    // Statistics tab
    markdown += `#### **Statistics**\n\n`;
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
    
    // Attacks tab with nested tabs
    if (monster.attacks && monster.attacks.length > 0) {
        markdown += `#### **Attacks**\n\n`;
        
        // Start nested tabs for attacks
        markdown += `<!-- tabs:start -->\n\n`;
        
        monster.attacks.forEach(attack => {
            markdown += `#### **${attack.name}**\n\n`;
            markdown += `| Property | Value |\n`;
            markdown += `|----------|-------|\n`;
            markdown += `| **To Hit** | ${attack.toHit} |\n`;
            markdown += `| **Damage** | ${attack.damage} |\n`;
            markdown += `| **Range** | ${attack.range} |\n`;
            markdown += `| **Target** | ${attack.target} |\n`;
            markdown += `| **Exertion** | ${attack.exertion} |\n\n`;
        });
        
        // End nested tabs for attacks
        markdown += `<!-- tabs:end -->\n\n`;
    }
    
    // End main tabs
    markdown += `<!-- tabs:end -->\n\n`;
    
    // Special Abilities (outside tabs)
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
    
    // Immunities (if any)
    if (monster.immunities && monster.immunities.length > 0) {
        markdown += `## Immunities\n\n`;
        monster.immunities.forEach(immunity => {
            markdown += `- ${immunity}\n`;
        });
        markdown += `\n`;
    }
    
    // Relations (outside tabs)
    if (monster.relations && monster.relations.length > 0) {
        markdown += `## Relations\n\n`;
        monster.relations.forEach(relation => {
            markdown += `- ${relation}\n`;
        });
        markdown += `\n`;
    }
    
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

// Function to read the main sidebar content
function readMainSidebar() {
    if (!fs.existsSync(MAIN_SIDEBAR_PATH)) {
        console.error(`❌ Main sidebar not found at ${MAIN_SIDEBAR_PATH}`);
        return null;
    }
    
    return fs.readFileSync(MAIN_SIDEBAR_PATH, 'utf8');
}

// Function to generate bestiary sidebar entries
function generateBestiarySidebarEntries(monstersByRank) {
    let entries = [];
    
    for (const rank of ['F', 'E', 'D', 'C', 'B', 'A', 'S']) {
        if (monstersByRank[rank]) {
            entries.push(`        - Rank ${rank}`);
            monstersByRank[rank].forEach(monster => {
                const filename = `${monster.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
                entries.push(`            - [${monster.name}](/bestiary/${filename})`);
            });
        }
    }
    
    return entries.join('\n');
}

// Function to update sidebar with bestiary entries
function updateSidebarWithBestiary(sidebarContent, bestiaryEntries) {
    // Find the bestiary line and replace/expand it
    const lines = sidebarContent.split('\n');
    const updatedLines = [];
    let bestiaryFound = false;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        if (line.includes('[Bestiary](/bestiary.md)')) {
            updatedLines.push(line);
            updatedLines.push(bestiaryEntries);
            bestiaryFound = true;
        } else {
            updatedLines.push(line);
        }
    }
    
    if (!bestiaryFound) {
        console.warn('⚠️  Bestiary entry not found in main sidebar');
    }
    
    return updatedLines.join('\n');
}

// Function to create sidebar for subdirectories
function createSubdirectorySidebar(enhancedSidebarContent, subdirectory) {
    const subdirSidebarPath = path.join(DOCS_DIR, subdirectory, '_sidebar.md');
    
    // Ensure the subdirectory exists
    const subdirPath = path.join(DOCS_DIR, subdirectory);
    if (!fs.existsSync(subdirPath)) {
        fs.mkdirSync(subdirPath, { recursive: true });
    }
    
    fs.writeFileSync(subdirSidebarPath, enhancedSidebarContent);
    console.log(`✅ Updated sidebar for ${subdirectory}/`);
}

// Main generation function
function generateBestiary() {
    console.log('🐉 Generating bestiary...');
    
    let allMonsters = [];
    
    // Load monsters from all sources
    for (const source of MONSTER_SOURCES) {
        console.log(`📂 Loading from: ${source.name}`);
        const monsterFiles = getAllMonsterFiles(source.path);
        console.log(`   Found ${monsterFiles.length} monster files`);
        
        // Load all monsters from this source
        for (const file of monsterFiles) {
            try {
                const data = fs.readFileSync(file, 'utf8');
                const monster = JSON.parse(data);
                const relativePath = path.relative(source.path, file);
                allMonsters.push({ 
                    ...monster, 
                    _sourceFile: relativePath,
                    _sourceName: source.name,
                    _priority: source.priority
                });
            } catch (error) {
                console.error(`❌ Error loading ${file}:`, error.message);
            }
        }
    }
    
    if (allMonsters.length === 0) {
        console.log('⚠️  No monster files found in any source.');
        return;
    }
    
    console.log(`📊 Total monsters loaded: ${allMonsters.length}`);
    
    // Remove duplicates (by name), prioritizing lower priority numbers
    const uniqueMonsters = [];
    const seen = new Set();
    
    allMonsters.sort((a, b) => a._priority - b._priority);
    
    for (const monster of allMonsters) {
        if (!seen.has(monster.name)) {
            uniqueMonsters.push(monster);
            seen.add(monster.name);
        } else {
            console.log(`🔄 Skipping duplicate: ${monster.name} from ${monster._sourceName}`);
        }
    }
    
    console.log(`🎯 Unique monsters after deduplication: ${uniqueMonsters.length}`);
    
    // Sort monsters by rank, then by name
    const rankOrder = { 'F': 0, 'E': 1, 'D': 2, 'C': 3, 'B': 4, 'A': 5, 'S': 6 };
    uniqueMonsters.sort((a, b) => {
        if (a.rank !== b.rank) {
            return rankOrder[a.rank] - rankOrder[b.rank];
        }
        return a.name.localeCompare(b.name);
    });
    
    // Group monsters by rank
    const rankGroupedMonsters = {};
    uniqueMonsters.forEach(monster => {
        if (!rankGroupedMonsters[monster.rank]) {
            rankGroupedMonsters[monster.rank] = [];
        }
        rankGroupedMonsters[monster.rank].push(monster);
    });
    
    // Generate individual monster pages
    const generatedFiles = [];
    for (const monster of uniqueMonsters) {
        const filename = `${monster.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
        const markdown = monsterToMarkdown(monster, monster._sourceFile, monster._sourceName);
        const outputPath = path.join(BESTIARY_DIR, filename);
        
        fs.writeFileSync(outputPath, markdown);
        generatedFiles.push(filename);
        console.log(`✅ Generated ${filename}`);
    }
    
    // Generate main bestiary index
    let indexMarkdown = `# Bestiary\n\n`;
    indexMarkdown += `Welcome to the WordSmith Bestiary! This section contains information about all creatures and monsters in the world.\n\n`;
    indexMarkdown += `*This bestiary is automatically generated from monster data files.*\n\n`;
    
    // Show source information
    indexMarkdown += `## Sources\n\n`;
    for (const source of MONSTER_SOURCES) {
        const sourceMonsters = uniqueMonsters.filter(m => m._sourceName === source.name);
        if (sourceMonsters.length > 0) {
            indexMarkdown += `- **${source.name}**: ${sourceMonsters.length} creatures\n`;
        }
    }
    indexMarkdown += `\n`;
    
    // Add monsters organized by rank
    for (const rank of ['F', 'E', 'D', 'C', 'B', 'A', 'S']) {
        if (rankGroupedMonsters[rank]) {
            indexMarkdown += `## Rank ${rank}\n\n`;
            rankGroupedMonsters[rank].forEach(monster => {
                const filename = `${monster.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
                const threatLevel = calculateThreatLevel(monster);
                indexMarkdown += `- [${monster.name}](bestiary/${filename}) *(${monster.size} ${monster.type.join('/')}, Threat Level: ${threatLevel})*\n`;
            });
            indexMarkdown += `\n`;
        }
    }
    
    fs.writeFileSync(path.join(DOCS_DIR, 'bestiary.md'), indexMarkdown);
    console.log(`✅ Generated bestiary index`);
    
    // Generate and update sidebars
    console.log('📝 Updating sidebars...');
    
    const mainSidebarContent = readMainSidebar();
    if (mainSidebarContent) {
        const bestiaryEntries = generateBestiarySidebarEntries(rankGroupedMonsters);
        const enhancedSidebar = updateSidebarWithBestiary(mainSidebarContent, bestiaryEntries);
        
        // Create sidebars for subdirectories that need them
        const subdirectories = ['bestiary', 'combat', 'species'];
        
        for (const subdir of subdirectories) {
            createSubdirectorySidebar(enhancedSidebar, subdir);
        }
        
        console.log(`✅ Updated ${subdirectories.length} subdirectory sidebars`);
    }
    
    console.log(`🎉 Bestiary generation complete! Generated ${generatedFiles.length} creature pages.`);
}

// Run the generator
if (require.main === module) {
    generateBestiary();
}

module.exports = { generateBestiary };
