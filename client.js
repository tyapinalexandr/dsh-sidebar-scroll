// Browser half of @local/dsh-sidebar-scroll.
//
// The sidebar viewport scrolls the navigation away before the workspace list
// moves, and while that viewport can still scroll it sets the list's
// overflow to hidden. Wheel input is split across the two in script. A finger
// drag is not, so once the navigation is gone the rows below the fold stay
// put. This keeps the list's own scroller open and, while a vertical touch is
// still cancelable, moves that scroller itself.
window.__ModuleLoader__.load({
	id: "@local/dsh-sidebar-scroll",
	factory() {
		const module = { exports: {} };

		/** List scroller inside the expanded sidebar viewport. The rail has no scrollport. */
		const LIST = "[data-sidebar-scrollport] [data-sidebar-list-area]";
		const STYLE_ID = "@local/dsh-sidebar-scroll";

		/**
		 * Open the list scroller even while the shell's scroll-state query would hide it,
		 * and leave a little room so the last row clears the column's bottom fade.
		 * @returns {() => void}
		 */
		function installCss() {
			if (typeof document === "undefined") return function () {};
			const previous = document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`);
			if (previous != null) previous.remove();
			const tag = document.createElement("style");
			tag.dataset.plugin = STYLE_ID;
			tag.dataset.pluginCss = STYLE_ID;
			tag.textContent = [
				`${LIST} {`,
				"  overflow-y: auto !important;",
				"  -webkit-overflow-scrolling: touch;",
				"}",
				`${LIST}::after {`,
				"  content: \"\";",
				"  display: block;",
				"  height: 12px;",
				"  pointer-events: none;",
				"}",
			].join("\n");
			document.head.appendChild(tag);
			return function () {
				tag.remove();
			};
		}

		/**
		 * Whether `delta` (positive scrolls down) still has room in the list.
		 * Overflow hidden still reports the full scroll height, and writing
		 * scrollTop moves the rows.
		 * @param {HTMLElement} list
		 * @param {number} delta
		 */
		function canMove(list, delta) {
			if (!(delta > 0 || delta < 0)) return false;
			const max = list.scrollHeight - list.clientHeight;
			if (max <= 1) return false;
			if (delta > 0) return list.scrollTop < max - 0.5;
			return list.scrollTop > 0.5;
		}

		/**
		 * @param {EventTarget | null} node
		 * @returns {HTMLElement | null}
		 */
		function listOf(node) {
			if (node == null || typeof node.closest !== "function") return null;
			const found = node.closest(LIST);
			return found instanceof HTMLElement ? found : null;
		}

		/**
		 * A rename field owns the gesture. A horizontal swipe is left to whoever
		 * closes the sidebar.
		 * @param {EventTarget | null} node
		 */
		function isField(node) {
			if (node == null || typeof node.closest !== "function") return false;
			return node.closest("input, textarea, [contenteditable='true']") != null;
		}

		/**
		 * Vertical finger drags on the workspace list scroll that list, including
		 * while the shell is still hiding its overflow. A gesture the browser has
		 * already claimed is left alone, so this does not add a second copy of a
		 * native scroll.
		 * @returns {() => void}
		 */
		function installTouchScroll() {
			if (typeof document === "undefined") return function () {};
			/** @type {{ list: HTMLElement, x: number, y: number, lastY: number, vertical: boolean } | null} */
			let drag = null;

			function start(event) {
				if (event.touches == null || event.touches.length !== 1) {
					drag = null;
					return;
				}
				const touch = event.touches[0];
				const origin = event.target;
				if (isField(origin)) {
					drag = null;
					return;
				}
				const list = listOf(origin);
				if (list == null) {
					drag = null;
					return;
				}
				drag = { list, x: touch.clientX, y: touch.clientY, lastY: touch.clientY, vertical: false };
			}

			function move(event) {
				if (drag == null || event.touches == null || event.touches.length !== 1) return;
				const touch = event.touches[0];
				const dx = touch.clientX - drag.x;
				const dy = touch.clientY - drag.y;
				if (!drag.vertical) {
					if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
					if (Math.abs(dx) >= Math.abs(dy)) {
						drag = null;
						return;
					}
					drag.vertical = true;
				}
				const step = drag.lastY - touch.clientY;
				drag.lastY = touch.clientY;
				if (!canMove(drag.list, step)) return;
				// A non-cancelable move is already a native scroll. Writing scrollTop
				// on top of it would move the list twice.
				if (!event.cancelable) return;
				drag.list.scrollTop += step;
				event.preventDefault();
			}

			function end() {
				drag = null;
			}

			const doc = document;
			doc.addEventListener("touchstart", start, { capture: true, passive: true });
			doc.addEventListener("touchmove", move, { capture: true, passive: false });
			doc.addEventListener("touchend", end, { capture: true, passive: true });
			doc.addEventListener("touchcancel", end, { capture: true, passive: true });
			return function () {
				drag = null;
				doc.removeEventListener("touchstart", start, { capture: true });
				doc.removeEventListener("touchmove", move, { capture: true });
				doc.removeEventListener("touchend", end, { capture: true });
				doc.removeEventListener("touchcancel", end, { capture: true });
			};
		}

		function apply(ctx) {
			ctx.effect(() => {
				const removeCss = installCss();
				const removeTouch = installTouchScroll();
				return function () {
					removeTouch();
					removeCss();
				};
			}, "sidebar-scroll: list scroller");
		}

		module.exports = { apply };
		return module.exports;
	},
});
