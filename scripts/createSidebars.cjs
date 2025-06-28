#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Utility to create consistent sidebars for docsify subdirectories
 * This ensures all subdirectories have the same navigation structure
 */

const DOCS_DIR = path.join(process.cwd(), 'public', 'docs');
const MAIN_SIDEBAR_PATH = path.join(DOCS_DIR, '_sidebar.md');

/**
 * Creates a sidebar for a subdirectory by copying the main sidebar
 * and optionally adding custom entries under a specific section
 * 
 * @param {string} subdirectory - Name of the subdirectory (e.g., 'bestiary', 'combat')
 * @param {Object} options - Configuration options
 * @param {string} options.sectionName - Section name to expand (e.g., 'Bestiary')
 * @param {Array} options.entries - Array of {name, path} objects to add
 */
function createSubdirectorySidebar(subdirectory, options = {}) {
    console.log(`📄 Creating sidebar for ${subdirectory}...`);
    
    // Read main sidebar
    if (!fs.existsSync(MAIN_SIDEBAR_PATH)) {
        console.error(`❌ Main sidebar not found at ${MAIN_SIDEBAR_PATH}`);
        return false;
    }
    
    let sidebarContent = fs.readFileSync(MAIN_SIDEBAR_PATH, 'utf8');
    
    // If we have custom entries to add
    if (options.sectionName && options.entries && options.entries.length > 0) {
        const lines = sidebarContent.split('\n');
        const newLines = [];
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            newLines.push(line);
            
            // Find the section line and add entries underneath
            const sectionPattern = new RegExp(`\\[${options.sectionName}\\]`);
            if (sectionPattern.test(line)) {
                options.entries.forEach(entry => {
                    if (entry.isGroup) {
                        newLines.push(`        - ${entry.name}`);
                        if (entry.children) {
                            entry.children.forEach(child => {
                                newLines.push(`            - [${child.name}](${child.path})`);
                            });
                        }
                    } else {
                        newLines.push(`        - [${entry.name}](${entry.path})`);
                    }
                });
            }
        }
        
        sidebarContent = newLines.join('\n');
    }
    
    // Write to subdirectory
    const subdirPath = path.join(DOCS_DIR, subdirectory);
    if (!fs.existsSync(subdirPath)) {
        fs.mkdirSync(subdirPath, { recursive: true });
    }
    
    const sidebarPath = path.join(subdirPath, '_sidebar.md');
    fs.writeFileSync(sidebarPath, sidebarContent);
    
    console.log(`✅ Created sidebar at ${sidebarPath}`);
    return true;
}

/**
 * Creates sidebars for all known subdirectories
 */
function createAllSubdirectorySidebars() {
    console.log('🔄 Creating sidebars for all subdirectories...');
    
    // Create basic sidebars for existing subdirectories
    const subdirectories = ['combat', 'species'];
    
    subdirectories.forEach(subdir => {
        const subdirPath = path.join(DOCS_DIR, subdir);
        if (fs.existsSync(subdirPath)) {
            createSubdirectorySidebar(subdir);
        }
    });
    
    console.log('✅ All subdirectory sidebars created');
}

// Export functions for use by other scripts
module.exports = {
    createSubdirectorySidebar,
    createAllSubdirectorySidebars
};

// Run if called directly
if (require.main === module) {
    const command = process.argv[2];
    
    if (command === 'all') {
        createAllSubdirectorySidebars();
    } else if (command && fs.existsSync(path.join(DOCS_DIR, command))) {
        createSubdirectorySidebar(command);
    } else {
        console.log('Usage: node createSidebars.cjs [subdirectory|all]');
        console.log('Examples:');
        console.log('  node createSidebars.cjs bestiary');
        console.log('  node createSidebars.cjs all');
    }
}
