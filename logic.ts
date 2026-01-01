import { App, TFile, Notice, FrontMatterCache } from 'obsidian';

export interface BidirectionalRule {
    left: string;
    right: string;
}

/**
 * Validates the rules to ensure no chaining and duplicates.
 * Returns null if valid, or an error message if invalid.
 */
export function validateRules(rules: BidirectionalRule[]): string | null {
    const adjacency: Map<string, Set<string>> = new Map();

    const addEdge = (u: string, v: string) => {
        if (!adjacency.has(u)) adjacency.set(u, new Set());
        adjacency.get(u)?.add(v);
        if (!adjacency.has(v)) adjacency.set(v, new Set());
        adjacency.get(v)?.add(u);
    };

    // Check for direct duplicates first
    const seen = new Set<string>();
    for (const rule of rules) {
        // Normalize order for duplicate checking
        const [a, b] = rule.left < rule.right ? [rule.left, rule.right] : [rule.right, rule.left];
        const key = `${a}|||${b}`;
        if (seen.has(key)) {
            return `Duplicate rule detected: ${rule.left} ⇔ ${rule.right}`;
        }
        seen.add(key);

        addEdge(rule.left, rule.right);
    }

    // Check connected components size
    const visited = new Set<string>();
    for (const node of adjacency.keys()) {
        if (!visited.has(node)) {
            let size = 0;
            const stack = [node];
            visited.add(node);

            while (stack.length > 0) {
                const curr = stack.pop()!;
                size++;
                const neighbors = adjacency.get(curr);
                if (neighbors) {
                    for (const neighbor of neighbors) {
                        if (!visited.has(neighbor)) {
                            visited.add(neighbor);
                            stack.push(neighbor);
                        }
                    }
                }
            }

            if (size > 2) {
                return `Chaining detected in connected component containing '${node}'. Max connected component size allowed is 2.`;
            }
        }
    }

    return null;
}

/**
 * Run the bidirectional check and update logic.
 */
export async function runBidirectionalCheck(app: App, rules: BidirectionalRule[]) {
    const markdownFiles = app.vault.getMarkdownFiles();

    // Convert rules to a more usable map for fast lookup
    const ruleMap = createRuleMap(rules);

    let modifiedCount = 0;

    for (const file of markdownFiles) {
        modifiedCount += await processFile(app, file, ruleMap);
    }

    if (modifiedCount > 0) {
        new Notice(`Bidirectional check complete. Updated ${modifiedCount} files/entries.`);
    } else {
        new Notice(`Bidirectional check complete. No changes needed.`);
    }
}

export function createRuleMap(rules: BidirectionalRule[]): Map<string, string> {
    const ruleMap = new Map<string, string>();
    for (const rule of rules) {
        ruleMap.set(rule.left, rule.right);
        ruleMap.set(rule.right, rule.left);
    }
    return ruleMap;
}

export async function processFile(app: App, file: TFile, ruleMap: Map<string, string>): Promise<number> {
    const cache = app.metadataCache.getFileCache(file);
    if (!cache || !cache.frontmatter) return 0;

    const frontmatter = cache.frontmatter;
    let localModCount = 0;

    for (const [key, value] of Object.entries(frontmatter)) {
        if (key === 'position') continue;
        if (!ruleMap.has(key)) continue;

        const targetKey = ruleMap.get(key)!;

        const links = extractLinks(value);

        for (const linkPath of links) {
            const targetFile = app.metadataCache.getFirstLinkpathDest(linkPath, file.path);

            if (!targetFile || !(targetFile instanceof TFile)) {
                continue;
            }

            // Now we check targetFile
            await app.fileManager.processFrontMatter(targetFile, (targetFm: any) => {
                let changed = false;
                let currentVal = targetFm[targetKey];

                if (!currentVal) {
                    // Create new as List (User requirement)
                    const linkString = app.fileManager.generateMarkdownLink(file, targetFile.path);
                    targetFm[targetKey] = [linkString];
                    changed = true;
                } else {
                    // Check if it is a list
                    if (!Array.isArray(currentVal)) {
                        new Notice(`Warning: Property '${targetKey}' in '${targetFile.basename}' is not a List. Skipping to prevent type mismatch.`);
                        return; // Skip this file's specific property update
                    }

                    // Check if link to 'file' exists
                    const currentLinks = extractLinks(currentVal);
                    const isAlreadyLinked = currentLinks.some(l => {
                        const lFile = app.metadataCache.getFirstLinkpathDest(l, targetFile.path);
                        return lFile === file;
                    });

                    if (!isAlreadyLinked) {
                        const linkString = app.fileManager.generateMarkdownLink(file, targetFile.path);
                        targetFm[targetKey].push(linkString);
                        changed = true;
                    }
                }

                if (changed) localModCount++;
            });
        }
    }
    return localModCount;
}

function extractLinks(value: any): string[] {
    if (value === undefined || value === null) return [];

    const rawStrings: string[] = [];
    if (Array.isArray(value)) {
        rawStrings.push(...value.map(String));
    } else {
        // Handle case where value is an object (unexpected in simpler frontmatter?)
        if (typeof value === 'object') return []; // Defensive
        rawStrings.push(String(value));
    }

    const links: string[] = [];
    const wikilinkRegex = /\[\[(.*?)(?:\|.*)?\]\]/g;

    for (const s of rawStrings) {
        let match;
        while ((match = wikilinkRegex.exec(s)) !== null) {
            links.push(match[1]);
        }
    }
    return links;
}
