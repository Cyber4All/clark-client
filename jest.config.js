const { createCjsPreset } = require("jest-preset-angular/presets");

module.exports = {
    ...createCjsPreset({ tsconfig: "<rootDir>/src/tsconfig.spec.json" }),
    roots: ["src"],
    setupFilesAfterEnv: ["<rootDir>/src/setup-jest.ts"],
    moduleNameMapper: {
        "^app/(.*)$": "<rootDir>/src/app/$1",
        "^entity/(.*)$": "<rootDir>/src/entity/$1",
        "^environments/(.*)$": "<rootDir>/src/environments/$1",
        "@env(.*)": "<rootDir>/src/environments/$1",
        "@entity(.*)": "<rootDir>/src/entity/$1",
        "^@package$": "<rootDir>/package.json",
    },
};
