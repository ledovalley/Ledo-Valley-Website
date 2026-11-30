"use client";

import { useRef } from "react";

/*
 * Quiet protection for public forms (contact, distributor):
 *  - a "website" box that people never see (hidden off-screen) but form-filling
 *    bots do fill in;
 *  - how long the form was open before sending (bots send instantly).
 * The server uses both to keep junk out of the inbox (it goes to the admin's
 * Spam tab). Real visitors notice nothing.
 *
 *   const trap = useSpamTrap();
 *   <form>… <SpamTrapField trapRef={trap.ref} /> …</form>
 *   api.post(url, { ...fields, ...trap.values() })
 */
export function useSpamTrap() {
    const openedAt = useRef(Date.now());
    const ref = useRef<HTMLInputElement>(null);
    return {
        ref,
        values: () => ({ website: ref.current?.value || "", elapsedMs: Date.now() - openedAt.current }),
        reset: () => {
            openedAt.current = Date.now();
        },
    };
}

export function SpamTrapField({ trapRef }: { trapRef: React.RefObject<HTMLInputElement | null> }) {
    return (
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
            <label>
                Website
                <input ref={trapRef} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
        </div>
    );
}
