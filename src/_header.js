/*
 * Nearest Time: insert the current time, rounded to an interval, with a prefix and suffix.
 * Built by tools/build.mjs from the files in src/ (order in tools/files.json): edit those, not this file.
 * https://github.com/27escape/nearest-time-obsidian (MIT licence)
 */
'use strict';
const obsidian = require('obsidian');
const { Plugin, PluginSettingTab, EditorSuggest, Modal, Notice, MarkdownRenderer } = obsidian;
