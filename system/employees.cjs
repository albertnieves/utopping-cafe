const { randomBytes, scryptSync, timingSafeEqual } = require("node:crypto");
module.exports = (db) => {
  const find = (name) =>
    db.prepare("SELECT * FROM employees WHERE username=?").get(name);
  return {
    verify(name, pin) {
      if (typeof name !== "string" || typeof pin !== "string") return null;
      const user = find(name);
      if (
        !user ||
        !timingSafeEqual(
          scryptSync(pin, user.salt, 32),
          Buffer.from(user.hash, "hex"),
        )
      )
        return null;
      return user.role;
    },
    list() {
      return db
        .prepare("SELECT username,role FROM employees ORDER BY username")
        .all();
    },
    change({ username, role, password, op }) {
      if (typeof username !== "string" || !/^\w[\w.-]{2,30}$/.test(username))
        throw Error("invalid");
      if (op === "removeEmployee") {
        db.prepare("DELETE FROM employees WHERE username=?").run(username);
        return;
      }
      if (
        !["bar", "manager"].includes(role) ||
        typeof password !== "string" ||
        password.trim().length < 10 ||
        password.length > 100
      )
        throw Error("invalid");
      const salt = randomBytes(16).toString("hex");
      db.prepare("INSERT OR REPLACE INTO employees VALUES(?,?,?,?)").run(
        username,
        role,
        salt,
        scryptSync(password, salt, 32).toString("hex"),
      );
    },
  };
};
