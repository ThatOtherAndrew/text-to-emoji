const skipTags = ['STYLE', 'SCRIPT'];

export default defineContentScript({
    matches: ['<all_urls>'],
    main() {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode as Text;
            if (
                node.textContent.trim().length === 0 ||
                (node.parentElement && skipTags.includes(node.parentElement.tagName))
            ) {
                continue;
            }

            console.log(node, node.textContent);
            node.textContent = node.textContent.toUpperCase();
        }
    },
});
