// When another device changed the same item, the version on the storage wins. The list
// shows that version by itself; this tells the user, who can choose their own instead.
function showConflicts(client) {
    const container = document.getElementById('conflict-notices');
    const notices = new Map();
    let lastRemovedId = null;

    function closeNotice(id) {
        notices.get(id)?.remove();
        notices.delete(id);
    }

    function describe(mine, theirs) {
        const title = '"' + (mine || theirs).todo_item_text + '"';
        if (!theirs) return title + ' was removed on another device, so it is gone here too.';
        if (!mine) return 'You removed ' + title + ', but it was changed on another device. It is back now.';
        return title + ' was also changed on another device. That version is shown now.';
    }

    function showNotice(id, mine, theirs) {
        closeNotice(id);

        const notice = document.createElement('div');
        notice.className = 'notification is-warning';

        const closeButton = document.createElement('button');
        closeButton.className = 'delete';
        closeButton.setAttribute('aria-label', 'Close');
        closeButton.addEventListener('click', () => closeNotice(id));

        const text = document.createElement('p');
        text.textContent = describe(mine, theirs);

        const mineButton = document.createElement('button');
        mineButton.className = 'button';
        mineButton.textContent = 'Use my version';
        mineButton.addEventListener('click', async () => {
            mineButton.disabled = true;
            try {
                if (mine) await client.storeObject('aTodoItem', id, mine);
                else await client.remove(id);
                closeNotice(id);
            } catch (error) {
                console.error('Error storing your version:', error);
                mineButton.disabled = false;
            }
        });

        notice.append(closeButton, text, mineButton);
        container.append(notice);
        notices.set(id, notice);
    }

    client.on('change', (event) => {
        // A version that was removed is `false` or `undefined`.
        const mine = event.oldValue || null;
        const theirs = event.newValue || null;
        const id = (theirs || mine)?.todo_item_id;
        if (!id) return;

        if (event.origin === 'window') {
            // The user went on with this item, so the older version is no longer theirs.
            closeNotice(id);
            if (!theirs) lastRemovedId = id;
        } else if (event.origin === 'conflict') {
            // The item is back, so "undo" would put the old version over the new one.
            if (!mine && id === lastRemovedId) document.querySelector('.undo-delete .delete').click();

            const same = mine && theirs && mine.todo_item_text === theirs.todo_item_text
                && mine.todo_item_status === theirs.todo_item_status;
            if (same) closeNotice(id);
            else showNotice(id, mine, theirs);
        }
    });
}
