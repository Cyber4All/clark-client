export const COPY = {
    TITLE: "Basic Information",
    NAME: "What is a name for this learning object?",
    CONTRIBUTORS: "Who worked on developing the materials?",
    CONTRIBUTORSTIP:
        "Include yourself if you helped develop the materials for this Learning Object.",
    LENGTH: "How long should it take to complete this learning object?",
    CHECKING_LENGTH: "Checking parent and child lengths…",
    LENGTH_ERROR:
        "We couldn’t check parent and child lengths. Try again to change the length.",
    RETRY: "Retry",
    LENGTH_TOOLTIP: (names: string) =>
        `This learning object must be longer than ${names}.`,
    PARENT_LENGTH_TOOLTIP: (names: string) =>
        `This learning object must be shorter than ${names}.`,
    PARENT_LENGTH_RESTRICTION: (names: string, multiple: boolean) =>
        `This learning object must be shorter than ${names}. To choose a longer length, move or unlink this object in ${multiple ? "each parent’s" : "the parent’s"} Hierarchy tab.`,
    LENGTH_RESTRICTION: (names: string, length: string, multiple: boolean) =>
        `This learning object must be longer than ${names}. To choose ${length}${length === "Nanomodule" ? "" : " or a shorter length"}, move or unlink ${multiple ? "those children" : "that child"} in the Hierarchy tab.`,
    NANO: "Nanomodule - up to 1 hour",
    MICRO: "Micromodule - 1 to 4 hours",
    MOD: "Module - between 4 and 10 hours",
    UNIT: "Unit - over 10 hours",
    COURSE: "Course - 15 weeks",
    LEVELS: "What academic levels is this content suited for?",
    QUESTION: "How would you describe this learning object?",
    COLLECTIONTIP:
        "Collection Name will be replaced with the collection selected when this draft is submitted.",
};
