import { App, Plugin, PluginSettingTab, Setting, ButtonComponent, Notice, TFile } from 'obsidian';
import { BidirectionalRule, validateRules, runBidirectionalCheck, processFile, createRuleMap } from './logic';

interface BidirectionalLinksSettings {
    rules: BidirectionalRule[];
    autoRun: boolean;
}

const DEFAULT_SETTINGS: BidirectionalLinksSettings = {
    rules: [],
    autoRun: false
}

export default class BidirectionalLinksPlugin extends Plugin {
    settings: BidirectionalLinksSettings;

    async onload() {
        await this.loadSettings();

        this.addCommand({
            id: 'run-bidirectional-check',
            name: 'Run Bidirectional Check',
            callback: async () => {
                const validationError = validateRules(this.settings.rules);
                if (validationError) {
                    new Notice('Configuration Error: ' + validationError);
                    return;
                }
                new Notice('Starting bidirectional check...');
                await runBidirectionalCheck(this.app, this.settings.rules);
            }
        });

        this.addSettingTab(new BidirectionalLinksSettingTab(this.app, this));

        this.registerEvent(
            this.app.vault.on('modify', async (file) => {
                if (!this.settings.autoRun) return;
                if (!(file instanceof TFile) || file.extension !== 'md') return;

                const validationError = validateRules(this.settings.rules);
                if (validationError) return;

                const ruleMap = createRuleMap(this.settings.rules);
                await processFile(this.app, file, ruleMap);
            })
        );
    }

    async loadSettings() {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    }

    async saveSettings() {
        await this.saveData(this.settings);
    }
}

class BidirectionalLinksSettingTab extends PluginSettingTab {
    plugin: BidirectionalLinksPlugin;
    newLeft: string = '';
    newRight: string = '';

    constructor(app: App, plugin: BidirectionalLinksPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl('h2', { text: 'Bidirectional Links Rules' });
        containerEl.createEl('p', { text: 'Note: Target properties should be defined as "List" type in Obsidian. Properties will be created as lists, and scalar properties will be skipped with a warning.', cls: 'setting-item-description' });

        new Setting(containerEl)
            .setName('Auto Run')
            .setDesc('Automatically update bidirectional links when a file is modified.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.autoRun)
                .onChange(async (value) => {
                    this.plugin.settings.autoRun = value;
                    await this.plugin.saveSettings();
                }));

        // --- Add New Rule Section ---
        const addDiv = containerEl.createDiv();
        addDiv.style.display = 'flex';
        addDiv.style.alignItems = 'center';
        addDiv.style.gap = '10px';
        addDiv.style.marginBottom = '20px';

        new Setting(addDiv)
            .setName('New Rule')
            .setDesc('Left Key')
            .addText(text => text
                .setPlaceholder('cause')
                .setValue(this.newLeft)
                .onChange(async (value) => {
                    this.newLeft = value;
                }));

        addDiv.createSpan({ text: '⇔' });

        new Setting(addDiv)
            .setDesc('Right Key')
            .addText(text => text
                .setPlaceholder('result')
                .setValue(this.newRight)
                .onChange(async (value) => {
                    this.newRight = value;
                }));

        new ButtonComponent(addDiv)
            .setButtonText('Add Rule')
            .setCta()
            .onClick(async () => {
                const left = this.newLeft.trim();
                const right = this.newRight.trim();

                if (!left || !right) {
                    new Notice('Both keys are required.');
                    return;
                }

                const tempRules = [...this.plugin.settings.rules, { left, right }];
                const error = validateRules(tempRules);

                if (error) {
                    new Notice(error);
                    return;
                }

                this.plugin.settings.rules = tempRules;
                await this.plugin.saveSettings();

                // Clear inputs
                this.newLeft = '';
                this.newRight = '';
                // Re-render
                this.display();
            });


        // --- Existing Rules Table ---
        const table = containerEl.createEl('table');
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';

        // Header
        const thead = table.createEl('thead');
        const headerRow = thead.createEl('tr');
        headerRow.style.textAlign = 'left';
        headerRow.createEl('th', { text: 'Left Key' });
        headerRow.createEl('th', { text: 'Right Key' });
        headerRow.createEl('th', { text: 'Action' });

        // Body
        const tbody = table.createEl('tbody');

        this.plugin.settings.rules.forEach((rule, index) => {
            const row = tbody.createEl('tr');
            row.style.borderBottom = '1px solid var(--background-modifier-border)';

            row.createEl('td', { text: rule.left });
            row.createEl('td', { text: rule.right });

            const actionTd = row.createEl('td');
            new ButtonComponent(actionTd)
                .setButtonText('Delete')
                .setWarning()
                .onClick(async () => {
                    this.plugin.settings.rules.splice(index, 1);
                    await this.plugin.saveSettings();
                    this.display();
                });
        });
    }
}
