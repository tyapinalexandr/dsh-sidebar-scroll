# Sidebar list scroll

English | [Русский](README.ru.md) | [中文](README.zh.md)

Keeps the workspace and chat list in the DeepSeek Harness sidebar scrollable through the last row.

The sidebar column scrolls its navigation away first, and while that column can still move it hides the list's own scroller. A wheel is handed across that boundary in script. A finger drag is not, so a long list of chats and folders stops short of the last rows. This plugin leaves the list scroller open and, for a vertical finger drag on the list, moves that scroller when the drag is still cancelable.

A horizontal swipe is left alone, so closing the sidebar by swiping still belongs to whatever handles that gesture.

## License

MIT. Copyright (c) 2026 tyapinalexandr.
