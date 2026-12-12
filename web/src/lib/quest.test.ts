import { describe, expect, it } from "vitest";
import { attemptName, friendlyError, gnomod, nextRealmPath, packageFiles, withPackageName } from "./quest";

const A = "g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg";

describe("quest helpers", () => {
  it("names attempts f1, f1v2, f1v3", () => {
    expect([1, 2, 3].map((n) => attemptName("f1", n))).toEqual(["f1", "f1v2", "f1v3"]);
  });

  it("picks the first free realm path", () => {
    expect(nextRealmPath(A, "f2", []).path).toBe(`gno.land/r/${A}/dungeon/f2`);
    const taken = [`gno.land/r/${A}/dungeon/f2`, `gno.land/r/${A}/dungeon/f2v2`];
    expect(nextRealmPath(A, "f2", taken)).toEqual({ path: `gno.land/r/${A}/dungeon/f2v3`, name: "f2v3" });
  });

  it("rewrites only the package clause", () => {
    const code = "// my realm\npackage f1\n\nimport \"x\"\n// package note";
    expect(withPackageName(code, "f1v2")).toBe("// my realm\npackage f1v2\n\nimport \"x\"\n// package note");
    expect(withPackageName("func A() {}", "f1")).toBe("package f1\n\nfunc A() {}");
  });

  it("writes gnomod.toml for the path", () => {
    expect(gnomod("gno.land/r/x/dungeon/f1")).toBe('module = "gno.land/r/x/dungeon/f1"\ngno = "0.9"\n');
  });

  it("extracts the panic message", () => {
    expect(friendlyError(new Error("tx failed\nVM panic: wrong greeting for \"Ada\"\nstack..."))).toBe('wrong greeting for "Ada"');
    // tm2-js-client: the panic is in .log, the message is generic
    const tm2 = Object.assign(new Error("unknown error: /abci.StringError"), { log: "wrong answer\nStacktrace:\n..." });
    expect(friendlyError(tm2)).toBe("wrong answer");
    const tm2b = Object.assign(new Error("unknown error: /abci.StringError"), { log: "msg 0\n--= Error =--\nData: clear O2, O3, O4 first\n" });
    expect(friendlyError(tm2b)).toBe("clear O2, O3, O4 first");
  });
});

describe("packageFiles", () => {
  it("sorts files by name, as the chain requires", () => {
    expect(packageFiles("p2", "gno.land/r/g1x/dungeon/p2", "package x").map((f) => f.name)).toEqual(["gnomod.toml", "p2.gno"]);
    expect(packageFiles("f1", "gno.land/r/g1x/dungeon/f1", "package x").map((f) => f.name)).toEqual(["f1.gno", "gnomod.toml"]);
    expect(packageFiles("p3v2", "gno.land/r/g1x/dungeon/p3v2", "package x")[1].body).toBe("package p3v2");
  });
});
