import { LearningObject } from "@entity";
import { HierarchyNode, HierarchyViewer } from "./hierarchy-tree.types";

/**
 * Whether the viewer may edit a child: they are its author or a contributor,
 * or they are an admin/editor. This mirrors the existing Builder access rule;
 * hierarchy permissions are unchanged (sc-40640).
 *
 * A RELEASED object is never editable from the hierarchy, whoever the viewer
 * is: it can only change through a revision, so it is always a linked,
 * read-only child (sc-40641). The API agrees (no one has write access to a
 * released object).
 */
export function canViewerEdit(
    payload: LearningObject,
    viewer: HierarchyViewer,
): boolean {
    if (
        payload.status === LearningObject.Status.RELEASED ||
        (viewer.reviewRootId &&
            payload.status === LearningObject.Status.UNRELEASED)
    ) {
        return false;
    }
    if (viewer.isAdminOrEditor) {
        return true;
    }
    if (!viewer.username) {
        return false;
    }

    return (
        payload.author?.username === viewer.username ||
        !!payload.contributors?.some((c) => c.username === viewer.username)
    );
}

/**
 * The fields needed to open a learning object in the Builder. Only present
 * values are returned so nodes do not carry `undefined` keys. `cuid` is an
 * empty string on an unsaved entity, which counts as absent.
 */
export function builderIdentity(
    payload: Pick<LearningObject, "cuid" | "version">,
): Pick<HierarchyNode, "cuid" | "version"> {
    return {
        ...(payload.cuid ? { cuid: payload.cuid } : {}),
        ...(typeof payload.version === "number"
            ? { version: payload.version }
            : {}),
    };
}

/**
 * The author's username, when known, for the details page address. Only
 * present values are returned so nodes do not carry `undefined` keys.
 */
export function authorIdentity(
    payload: Pick<LearningObject, "author">,
): Pick<HierarchyNode, "authorUsername"> {
    const username = payload.author?.username;

    return username ? { authorUsername: username } : {};
}

/**
 * Map one API child into the tree view-model (without its children).
 *
 * `key` is the unique occurrence key for this appearance in the tree (see
 * {@link HierarchyNode.id}); it defaults to the learning object id.
 *
 * A child the viewer cannot edit becomes a linked/read-only ROOT
 * (`editable: false, linkedRoot: true`). Anything under a read-only node is
 * fully immutable (`insideReadOnly`), so it is never marked as a linked root.
 */
export function toHierarchyNode(
    payload: LearningObject,
    viewer: HierarchyViewer,
    insideReadOnly = false,
    key: string = payload.id,
): HierarchyNode {
    // A review draft is never a movable linked root, even at the first level.
    if (
        viewer.reviewRootId &&
        payload.status === LearningObject.Status.UNRELEASED
    ) {
        return {
            id: key,
            learningObjectId: payload.id,
            reviewDraft: true,
            name: payload.name,
            length: payload.length,
            editable: false,
            children: [],
        };
    }
    const editable = !insideReadOnly && canViewerEdit(payload, viewer);

    return {
        id: key,
        learningObjectId: payload.id,
        ...builderIdentity(payload),
        ...authorIdentity(payload),
        name: payload.name,
        length: payload.length,
        editable,
        ...(!editable && !insideReadOnly ? { linkedRoot: true } : {}),
        children: [],
    };
}
