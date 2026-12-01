"use client";

import {
    DeleteLinkButton,
    EditLinkButton,
    LinkToolbar,
    OpenLinkButton,
} from "@blocknote/react";
import type { LinkToolbarProps } from "@blocknote/react";

/**
 * The default link toolbar plus the link's destination above the buttons, so
 * hovering a link shows where it goes without opening the edit form.
 */
export function EditorLinkToolbar(props: LinkToolbarProps) {
    return (
        <LinkToolbar {...props}>
            <span className="editor-link-destination" title={props.url}>
                {props.url}
            </span>
            <div className="editor-link-actions">
                <EditLinkButton
                    url={props.url}
                    text={props.text}
                    range={props.range}
                    setToolbarOpen={props.setToolbarOpen}
                    setToolbarPositionFrozen={props.setToolbarPositionFrozen}
                />
                <OpenLinkButton url={props.url} />
                <DeleteLinkButton
                    range={props.range}
                    setToolbarOpen={props.setToolbarOpen}
                />
            </div>
        </LinkToolbar>
    );
}

export default EditorLinkToolbar;
