import fs from 'fs';
import path from 'path';

// List of contract files that need fixing
const contractFiles = [
  'contracts/reputation-system.clar',
  'contracts/simple-market-place.clar',
  'contracts/staking-contract.clar',
  'contracts/streak-counter.clar',
  'contracts/token-timelock.clar'
];

console.log('Fixing block-height references in contracts...\n');

contractFiles.forEach(filePath => {
  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  Skipping ${filePath} (not found)`);
    return;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  const originalContent = content;
  
  // Replace all instances of block-height with stacks-block-height
  // Use word boundaries to avoid replacing parts of other words
  content = content.replace(/\bblock-height\b/g, 'stacks-block-height');
  
  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    const count = (originalContent.match(/\bblock-height\b/g) || []).length;
    console.log(`✅ Fixed ${filePath} (${count} replacements)`);
  } else {
    console.log(`✓  ${filePath} (no changes needed)`);
  }
});

console.log('\n✨ All contracts fixed!\n');
console.log('Next steps:');
console.log('1. Run: clarinet check');
console.log('2. Run: npm test');