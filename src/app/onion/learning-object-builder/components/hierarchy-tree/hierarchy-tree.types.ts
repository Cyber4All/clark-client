import { LearningObject } from "@entity";

/**
 * View-model for a single node in the Builder Hierarchy tree.
 *
 * This is a feature-local presentation model for sc-40233. It intentionally
 * does NOT reuse the persisted `LearningObject` entity directly because the
 * tree needs presentation-only state (expanded, editable/linked) and, for this
 * story, is driven by mock/local data rather than real API responses.
 *
 * Later stories (sc-40236 wire create-new-child, sc-40237 wire link-existing)
 * replace the mock source that produces these nodes with real hierarchy data;
 * the shape here is the seam they attach to.
 */
export interface HierarchyNode {
    /**
     * Unique key of this OCCURRENCE in the tree, used for tracking, expand
     * state, drag/drop hit-testing, focus, and every move.
     *
     * A learning object can have several parents, so the same learning object
     * can appear more than once. Each appearance has its own `id`. For loaded
     * data this is the path of learning object ids from the root (for example
     * `root/unit-1/module-7`), assigned once at load and never recomputed when
     * a node is moved. The root's `id` is its learning object id.
     *
     * Do NOT send this to the API; use {@link learningObjectId}.
     */
    id: string;

    /**
     * The id of the learning object this node represents. Equal for every
     * occurrence of a shared child. Always set for loaded data; optional only
     * so small local trees (tests) can omit it, in which case {@link id}
     * stands in (`learningObjectId ?? id`). Persistence stories must use this
     * field when calling the API.
     */
    learningObjectId?: string;

    /**
     * Stable content id and version of the learning object. Together they
     * build the Builder URL (`/onion/learning-object-builder/:cuid/:version`)
     * used by "Edit in Builder". Optional so small local trees (tests) can omit
     * them; a node without them cannot be opened in the Builder.
     */
    cuid?: string;
    version?: number;

    /**
     * Username of the author. With {@link cuid} and {@link version} it builds
     * the public details page address (`/details/:username/:cuid/:version`),
     * which a read-only (linked or inherited) node opens instead of a Builder.
     */
    authorUsername?: string;

    /** Display name of the learning object. */
    name: string;

    /** Length of the learning object; drives the length pill and the ordering/validity rules. */
    length: LearningObject.Length;

    /**
     * Whether the current user may EDIT this node: rename it, change its length,
     * add/remove/reorder its own children, or open its Builder.
     *
     * `false` marks a linked/read-only node whose content and internal
     * relationships are owned by another object/author. Editability is about
     * modification only — it does not by itself decide whether the node can be
     * MOVED. See {@link linkedRoot}.
     */
    editable: boolean;

    /** A draft visible only as metadata during an administrator's review. */
    reviewDraft?: boolean;
    /** This node's children could not be loaded. */
    childrenUnavailable?: boolean;

    /**
     * Marks the ROOT of a linked subtree — the object the author searched for
     * and linked into their hierarchy.
     *
     * A linked root is read-only ({@link editable} is `false`) but may still be
     * MOVED as a whole unit (with its entire subtree) into any valid parent,
     * because the author owns the relationship that references it. Its
     * descendants are NOT linked roots: they are fully immutable — they cannot
     * be moved independently, dropped onto, renamed, or re-parented.
     *
     * Only set on the top node of a linked subtree; omitted/false elsewhere.
     */
    linkedRoot?: boolean;

    /** Direct children of this node (the composed/effective subtree). */
    children: HierarchyNode[];

    /** Presentation-only expand/collapse state for this branch. */
    expanded?: boolean;
}

/** Name and length the author chooses for a new child learning object (sc-40236). */
export interface NewChildRequest {
    /** Display name, already trimmed. */
    name: string;
    /** Length of the new child; must be shorter than its parent's. */
    length: LearningObject.Length;
}

/** Discriminates the two actions offered by a node's `+` contextual menu. */
export type AddChildAction = "create-new" | "add-existing";

/**
 * Stable identifier for an Action_Menu item on a Node_Row.
 *
 * Each action has a unique id so additional actions (e.g. the future
 * "add-child" Add Child Object action) can be added to the same menu structure
 * without identifier collision. `"move"` and `"remove"` (sc-40642) move or
 * unlink a child. `"add-child"` (sc-40236) creates a new learning object as a
 * child of the node. `"link-existing"` (sc-40641) searches released learning
 * objects and links one as a read-only child. `"edit-in-builder"` opens the
 * node's Builder in a new tab. `"view-details"` opens a read-only node's
 * public details page in a new tab.
 */
export type NodeActionId =
    | "move"
    | "remove"
    | "add-child"
    | "link-existing"
    | "edit-in-builder"
    | "view-details";

/** A single rendered Action_Menu item for a node row. */
export interface NodeAction {
    /** Unique action identifier within the node's Action_Menu. */
    id: NodeActionId;

    /** Visible, human-readable label, e.g. "Move Object". */
    label: string;

    /** FontAwesome classes for the item icon, matching the tree's icon style. */
    icon: string;

    /**
     * Whether the item is disabled/non-selectable. "Move Object" is disabled
     * when `canMove` is false — a root, a linked-subtree descendant, or when
     * eligibility is undetermined.
     */
    disabled: boolean;
}

/**
 * A single valid destination parent for a pending non-drag move, surfaced by
 * the Move_Destination_Picker. Computed read-only from the current tree using
 * the same predicates the drag path uses, so the picker never offers a
 * destination the move engine would reject.
 */
export interface MoveDestination {
    /** Destination parent node id (passed to `moveNode` as targetId). */
    id: string;

    /** Destination parent display name (for the picker list; may be ""). */
    name: string;

    /** Destination parent length, for badge/icon parity with the tree. */
    length: LearningObject.Length;

    /**
     * Current child count of the destination parent. Equals the append index
     * (index === childCount means "append as last child").
     */
    childCount: number;

    /** True when this destination is the node's current parent (reorder). */
    isCurrentParent: boolean;
}

/**
 * Load state of the Hierarchy tab.
 *
 *  - `loading`: the hierarchy request is in flight
 *  - `ready`:   the hierarchy loaded and the root has at least one child
 *  - `empty`:   the hierarchy loaded and the root has no children
 *  - `error`:   the root request failed; the author can retry
 */
export type HierarchyLoadStatus = "loading" | "ready" | "empty" | "error";

/** The signed-in user facts that decide whether a child is editable. */
export interface HierarchyViewer {
    username?: string;
    isAdminOrEditor: boolean;
    /** Only set for an admin viewing a waiting or in-review root. */
    reviewRootId?: string;
}
