import emojilib from 'emojilib';
import levenschtein from 'fast-levenshtein';

const skipTags = ['STYLE', 'SCRIPT'];
let emojiMap: Record<string, string[]> = {};

for (const [emoji, keywords] of Object.entries(emojilib)) {
    for (const keyword of keywords) {
        if (!emojiMap[keyword]) {
            emojiMap[keyword] = [];
        }
        emojiMap[keyword].push(emoji);
    }
}

function textToEmoji(text: string): string {
    let minDistance = Infinity;
    let closestKeyword = '';
    for (const keyword of Object.keys(emojiMap)) {
        const distance = levenschtein.get(text, keyword);
        if (distance < minDistance) {
            minDistance = distance;
            closestKeyword = keyword;
        }
    }

    return emojiMap[closestKeyword]?.[0];
}

function connectObserver(observer: MutationObserver) {
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
    });
}

function transformText(text: string): string {
    return text.replace(/\w+/g, textToEmoji);
}

function processTextNode(node: Text, observer: MutationObserver | null = null) {
    if (
        node.textContent.trim().length === 0 ||
        (node.parentElement && skipTags.includes(node.parentElement.tagName))
    ) {
        return;
    }

    observer?.disconnect();
    node.textContent = transformText(node.textContent);
    if (observer !== null) connectObserver(observer);
}

function walkNode(node: Node) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        processTextNode(walker.currentNode as Text);
    }
}

export default defineContentScript({
    matches: ['<all_urls>'],
    main() {
        const observer = new MutationObserver(mutations => {
            for (const mutation of mutations) {
                if (mutation.type === 'characterData') {
                    processTextNode(mutation.target as Text, observer);
                    continue;
                }

                if (mutation.type !== 'childList') continue;

                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === Node.TEXT_NODE) {
                        processTextNode(node as Text, observer);
                    } else if (node.nodeType === Node.ELEMENT_NODE) {
                        walkNode(node);
                    }
                });
            }
        });

        // Initial walk
        walkNode(document.body);

        // Observe for changes
        connectObserver(observer);
    },
});
