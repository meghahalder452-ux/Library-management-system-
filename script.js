"use strict";
/* Library Management System: BCA Semester 3
   OOP (classes, inheritance, encapsulation) | Data structures (stack, queue, linked list,
   hash map, sorting, searching) | DBMS (tables, keys, SQL-style queries) | Web (DOM, events, localStorage) */

const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const KEY = "lms_bca_sem3";
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const diffDays = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

/* ---------- OOP: classes, inheritance, encapsulation ---------- */
class Person {
  #name;
  constructor(id, name) { this.id = id; this.#name = name; }
  get name() { return this.#name; }
  get type() { return "Person"; }
  get limit() { return 0; }
  get days() { return 0; }
  get finePerDay() { return 0; }
}
class Student extends Person {
  get type() { return "Student"; } get limit() { return 3; } get days() { return 14; } get finePerDay() { return 2; }
}
class Faculty extends Person {
  get type() { return "Faculty"; } get limit() { return 8; } get days() { return 30; } get finePerDay() { return 1; }
}
const makeMember = d => d.type === "Faculty" ? new Faculty(d.id, d.name) : new Student(d.id, d.name); // polymorphism

/* ---------- Data structures ---------- */
class Node { constructor(v) { this.value = v; this.next = null; } }
class LinkedList {
  constructor() { this.head = null; this.size = 0; }
  append(v) {
    const n = new Node(v);
    if (!this.head) this.head = n; else { let c = this.head; while (c.next) c = c.next; c.next = n; }
    this.size++;
  }
  toArray() { const a = []; for (let c = this.head; c; c = c.next) a.push(c.value); return a; }
}
function mergeSort(a, cmp, st) {
  if (a.length < 2) return a;
  const m = a.length >> 1, l = mergeSort(a.slice(0, m), cmp, st), r = mergeSort(a.slice(m), cmp, st), o = [];
  let i = 0, j = 0;
  while (i < l.length && j < r.length) { st.n++; o.push(cmp(l[i], r[j]) <= 0 ? l[i++] : r[j++]); }
  return o.concat(l.slice(i), r.slice(j));
}
function bubbleSort(a, cmp, st) {
  a = [...a];
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - i - 1; j++) {
      st.n++;
      if (cmp(a[j], a[j + 1]) > 0) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; swapped = true; }
    }
    if (!swapped) break;
  }
  return a;
}
function binarySearch(arr, key) {
  let lo = 0, hi = arr.length - 1, steps = 0;
  while (lo <= hi) {
    steps++;
    const mid = (lo + hi) >> 1;
    if (arr[mid].isbn === key) return { i: mid, steps };
    if (arr[mid].isbn < key) lo = mid + 1; else hi = mid - 1;
  }
  return { i: -1, steps };
}
function linearSearch(arr, key) {
  for (let i = 0; i < arr.length; i++) if (arr[i].isbn === key) return { i, steps: i + 1 };
  return { i: -1, steps: arr.length };
}

/* ---------- State and storage (web storage) ---------- */
function seed() {
  const b = (isbn, title, author, category, copies) => ({ isbn, title, author, category, copies, available: copies });
  return {
    books: [
      b("9780198099307", "Data Structures Using C", "Reema Thareja", "Computer Science", 3),
      b("9780133970777", "Fundamentals of Database Systems", "Elmasri and Navathe", "Computer Science", 2),
      b("9781119800361", "Operating System Concepts", "Silberschatz", "Computer Science", 2),
      b("9781491910771", "Head First Java", "Kathy Sierra", "Programming", 2),
      b("9788183331630", "Let Us C", "Yashavant Kanetkar", "Programming", 4),
      b("9780262033848", "Introduction to Algorithms", "Cormen", "Computer Science", 1),
      b("9788126519903", "Discrete Mathematics", "Kenneth Rosen", "Mathematics", 2),
      b("9780596517748", "JavaScript: The Good Parts", "Douglas Crockford", "Web", 2)
    ],
    members: [
      { id: "M001", name: "Ananya Das", type: "Student" },
      { id: "M002", name: "Rohit Sharma", type: "Student" },
      { id: "M003", name: "Dr. S. Banerjee", type: "Faculty" }
    ],
    tx: [], wait: {}, stack: [], recent: [], nextTx: 1
  };
}
let S = (() => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.books) return d; } catch (e) { } return seed(); })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const bookIndex = () => new Map(S.books.map(b => [b.isbn, b])); // hash map
const memberObj = id => { const d = S.members.find(m => m.id === id); return d && makeMember(d); };
const activeTx = () => S.tx.filter(t => !t.returnDate);

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ---------- Library operations ---------- */
function issueBook(memberId, isbn) {
  const m = memberObj(memberId), b = bookIndex().get(isbn);
  if (!m || !b) return "Choose a member and a book.";
  const mine = activeTx().filter(t => t.memberId === memberId);
  if (mine.length >= m.limit) return `${m.name} already has ${m.limit} books, the limit for a ${m.type.toLowerCase()}.`;
  if (mine.some(t => t.isbn === isbn)) return `${m.name} already has this book.`;
  const q = S.wait[isbn] || (S.wait[isbn] = []);
  if (b.available < 1) {
    if (q.includes(memberId)) return "Already in the queue for this book.";
    q.push(memberId); // enqueue
    save(); render();
    return `No copy free. ${m.name} joined the queue at position ${q.length}.`;
  }
  if (q.length && q[0] !== memberId) return `Next copy is reserved for ${memberObj(q[0])?.name || "another member"} (first in queue).`;
  if (q[0] === memberId) q.shift(); // dequeue
  b.available--;
  const t = { id: "T" + String(S.nextTx++).padStart(3, "0"), isbn, memberId, issueDate: today(), dueDate: addDays(today(), m.days), returnDate: null, fine: 0 };
  S.tx.push(t); S.stack.push({ type: "issue", id: t.id });
  save(); render();
  return `Issued "${b.title}" to ${m.name}. Due ${t.dueDate}.`;
}
function returnBook(txId, date) {
  const t = S.tx.find(x => x.id === txId && !x.returnDate);
  if (!t) return "Choose an issued book.";
  if (date < t.issueDate) return "Return date cannot be before the issue date.";
  const m = memberObj(t.memberId), b = bookIndex().get(t.isbn);
  t.returnDate = date;
  t.fine = Math.max(0, diffDays(t.dueDate, date)) * m.finePerDay;
  b.available++;
  S.stack.push({ type: "return", id: t.id });
  const next = (S.wait[t.isbn] || [])[0];
  save(); render();
  return `Returned "${b.title}". Fine: ₹${t.fine}.` + (next ? ` ${memberObj(next)?.name} is next in the queue.` : "");
}
function undo() {
  const a = S.stack.pop();
  if (!a) return "Nothing to undo.";
  const t = S.tx.find(x => x.id === a.id), b = bookIndex().get(t.isbn);
  if (a.type === "issue") { S.tx = S.tx.filter(x => x.id !== t.id); b.available++; }
  else { t.returnDate = null; t.fine = 0; b.available--; }
  save(); render();
  return `Undid ${a.type} ${a.id}.`;
}

/* ---------- Rendering helpers ---------- */
function table(cols, rows) {
  if (!rows.length) return `<p class="empty">No records.</p>`;
  return `<table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
const bookTitle = isbn => esc(bookIndex().get(isbn)?.title ?? isbn);
const memberName = id => esc(S.members.find(m => m.id === id)?.name ?? id);

function renderDashboard() {
  const copies = S.books.reduce((s, b) => s + b.copies, 0), out = activeTx();
  const late = out.filter(t => t.dueDate < today());
  const fines = S.tx.reduce((s, t) => s + t.fine, 0);
  const st = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  $("#stats").innerHTML = st(S.books.length, "Titles") + st(copies, "Copies") + st(out.length, "Books issued") + st(late.length, "Overdue") + st("₹" + fines, "Fines charged") + st(S.members.length, "Members");
  $("#overdue").innerHTML = `<div class="scroll">${table(["Book", "Member", "Due", "Days late"], late.map(t => [bookTitle(t.isbn), memberName(t.memberId), t.dueDate, `<span class="late">${diffDays(t.dueDate, today())}</span>`]))}</div>`;
}
function renderBooks() {
  const q = $("#q").value.trim().toLowerCase(), key = $("#sortBy").value, algo = $("#algo").value;
  let list = S.books.filter(b => !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
  const st = { n: 0 }, cmp = (a, b) => String(a[key]).localeCompare(String(b[key]));
  list = algo === "merge" ? mergeSort(list, cmp, st) : bubbleSort(list, cmp, st);
  $("#sortInfo").textContent = `${list.length} books sorted by ${key} with ${algo} sort in ${st.n} comparisons. Merge sort is O(n log n); bubble sort is O(n²).`;
  $("#bookTable").innerHTML = table(["ISBN", "Title", "Author", "Category", "Available", ""], list.map(b => [
    b.isbn, `<button class="link" data-act="view" data-id="${b.isbn}">${esc(b.title)}</button>`, esc(b.author), esc(b.category),
    `<span class="${b.available ? "ok" : "late"}">${b.available} of ${b.copies}</span>`,
    `<button class="danger" data-act="delbook" data-id="${b.isbn}">Delete</button>`]));
}
function renderMembers() {
  $("#memTable").innerHTML = table(["ID", "Name", "Type", "Books held", "Limit"], S.members.map(d => {
    const m = makeMember(d);
    return [m.id, esc(m.name), m.type, activeTx().filter(t => t.memberId === m.id).length, m.limit];
  }));
}
function renderCirc() {
  const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`, keep = (sel, html) => { const old = sel.value; sel.innerHTML = html; if (old) sel.value = old; };
  keep($("#iMember"), S.members.map(m => opt(m.id, `${m.name} (${m.type})`)).join(""));
  keep($("#iBook"), S.books.map(b => opt(b.isbn, `${b.title} (${b.available} free)`)).join(""));
  keep($("#hMember"), S.members.map(m => opt(m.id, m.name)).join(""));
  const out = activeTx();
  $("#rTx").innerHTML = out.length ? out.map(t => opt(t.id, `${t.id}: ${bookIndex().get(t.isbn)?.title} → ${S.members.find(m => m.id === t.memberId)?.name}`)).join("") : opt("", "No books are out");
  if (!$("#rDate").value) $("#rDate").value = today();
  $("#txTable").innerHTML = table(["ID", "Book", "Member", "Issued", "Due", "Returned", "Fine"], [...S.tx].reverse().map(t => [
    t.id, bookTitle(t.isbn), memberName(t.memberId), t.issueDate, t.dueDate, t.returnDate || `<span class="pill">Out</span>`, "₹" + t.fine]));
}
function renderDS() {
  $("#stackBox").innerHTML = S.stack.length ? [...S.stack].reverse().map((a, i) => `<div class="stackitem">${i === 0 ? "Top: " : ""}${a.type} ${a.id}</div>`).join("") : `<p class="empty">Stack is empty.</p>`;
  const waits = Object.entries(S.wait).filter(([, q]) => q.length);
  $("#queueBox").innerHTML = waits.length ? waits.map(([isbn, q]) => `<div class="qitem"><b>${bookTitle(isbn)}</b><div class="chain">${q.map((id, i) => `${i ? "<i>→</i>" : "<i>front</i>"}<span>${memberName(id)}</span>`).join("")}</div></div>`).join("") : `<p class="empty">No reservations. Issue a book with no free copy to see one.</p>`;
  const ll = new LinkedList();
  S.tx.filter(t => t.memberId === $("#hMember").value).forEach(t => ll.append(`${t.id} ${bookIndex().get(t.isbn)?.title ?? ""}`));
  $("#listBox").innerHTML = ll.size ? `<div class="chain">${ll.toArray().map((v, i) => `${i ? "<i>→</i>" : ""}<span>${esc(v)}</span>`).join("")}<i>→ null</i></div>` : `<p class="empty">No history for this member.</p>`;
  $("#recentBox").innerHTML = S.recent.length ? [...S.recent].reverse().map(i => `<div class="stackitem">${bookTitle(i)}</div>`).join("") : `<p class="empty">Click a book title in the catalogue.</p>`;
}
function render() { renderDashboard(); renderBooks(); renderMembers(); renderCirc(); renderDS(); }

/* ---------- Events ---------- */
document.addEventListener("click", e => {
  const nav = e.target.closest("[data-view]");
  if (nav) {
    document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b === nav));
    document.querySelectorAll(".view").forEach(v => v.hidden = v.id !== "v-" + nav.dataset.view);
    return;
  }
  const a = e.target.closest("[data-act]");
  if (a) {
    if (a.dataset.act === "view") { S.recent = [...S.recent.filter(i => i !== a.dataset.id), a.dataset.id].slice(-5); save(); renderDS(); toast("Pushed onto the recently viewed stack."); }
    if (a.dataset.act === "delbook") {
      if (activeTx().some(t => t.isbn === a.dataset.id)) return toast("Copies of this book are still issued.");
      S.books = S.books.filter(b => b.isbn !== a.dataset.id); save(); render(); toast("Book deleted.");
    }
  }
  if (e.target.dataset.sql) { $("#sql").value = e.target.dataset.sql; runSql(); }
});

$("#bookForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), err = $("#bookErr");
  f.isbn = f.isbn.replace(/[-\s]/g, ""); f.copies = parseInt(f.copies, 10);
  if (!/^\d{10}(\d{3})?$/.test(f.isbn)) return err.textContent = "ISBN must be 10 or 13 digits.";
  if (!f.title.trim() || !f.author.trim() || !f.category.trim()) return err.textContent = "Fill in title, author and category.";
  if (!(f.copies >= 1 && f.copies <= 50)) return err.textContent = "Copies must be between 1 and 50.";
  if (bookIndex().has(f.isbn)) return err.textContent = "A book with this ISBN already exists.";
  err.textContent = "";
  S.books.push({ isbn: f.isbn, title: f.title.trim(), author: f.author.trim(), category: f.category.trim(), copies: f.copies, available: f.copies });
  save(); render(); e.target.reset(); toast("Book added.");
});
$("#memForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), err = $("#memErr");
  if (f.name.trim().length < 3) return err.textContent = "Enter the full name (at least 3 characters).";
  err.textContent = "";
  S.members.push({ id: "M" + String(S.members.length + 1).padStart(3, "0"), name: f.name.trim(), type: f.type });
  save(); render(); e.target.reset(); toast("Member registered.");
});
const say = m => { $("#circMsg").textContent = m; toast(m); };
$("#issueForm").addEventListener("submit", e => { e.preventDefault(); say(issueBook($("#iMember").value, $("#iBook").value)); });
$("#returnForm").addEventListener("submit", e => { e.preventDefault(); say(returnBook($("#rTx").value, $("#rDate").value || today())); });
$("#undoBtn").addEventListener("click", () => say(undo()));
["q", "sortBy", "algo"].forEach(id => $("#" + id).addEventListener("input", renderBooks));
$("#hMember").addEventListener("change", renderDS);
$("#searchForm").addEventListener("submit", e => {
  e.preventDefault();
  const key = $("#sIsbn").value.trim(), sorted = [...S.books].sort((a, b) => a.isbn.localeCompare(b.isbn));
  const l = linearSearch(S.books, key), b = binarySearch(sorted, key);
  $("#searchBox").innerHTML = key ? `<p class="note">${b.i < 0 ? "ISBN not found." : "Found: " + esc(sorted[b.i].title)}</p>
    <p>Linear search: <b>${l.steps}</b> steps, O(n)<br>Binary search: <b>${b.steps}</b> steps, O(log n), needs sorted data</p>` : "";
});

/* ---------- Mini SQL engine (DBMS) ---------- */
function tables() {
  return {
    books: S.books.map(b => ({ ...b })),
    members: S.members.map(m => ({ member_id: m.id, name: m.name, type: m.type })),
    transactions: S.tx.map(t => ({ tx_id: t.id, isbn: t.isbn, member_id: t.memberId, issue_date: t.issueDate, due_date: t.dueDate, return_date: t.returnDate || "", fine: t.fine }))
  };
}
function runSql() {
  const out = $("#sqlOut"), q = $("#sql").value.trim().replace(/;$/, "");
  const m = q.match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(\w+)\s*(=|>|<|like)\s*'?([^']*?)'?)?(?:\s+order\s+by\s+(\w+))?$/i);
  if (!m) return out.innerHTML = `<p class="err">Syntax error. Use: SELECT cols FROM table [WHERE col = value] [ORDER BY col]</p>`;
  const [, cols, tbl, wc, op, val, ord] = m, data = tables()[tbl.toLowerCase()];
  if (!data) return out.innerHTML = `<p class="err">Unknown table "${esc(tbl)}". Tables: books, members, transactions.</p>`;
  let rows = data;
  if (wc) {
    if (!(wc in (rows[0] || data[0] || { [wc]: 1 }))) return out.innerHTML = `<p class="err">Unknown column "${esc(wc)}".</p>`;
    rows = rows.filter(r => {
      const v = r[wc], num = typeof v === "number";
      if (op === "=") return String(v).toLowerCase() === val.toLowerCase();
      if (op === ">") return num ? v > +val : String(v) > val;
      if (op === "<") return num ? v < +val : String(v) < val;
      return String(v).toLowerCase().includes(val.replace(/%/g, "").toLowerCase());
    });
  }
  if (ord) rows = [...rows].sort((a, b) => a[ord] > b[ord] ? 1 : a[ord] < b[ord] ? -1 : 0);
  if (/^count\(\*\)$/i.test(cols)) return out.innerHTML = table(["COUNT(*)"], [[rows.length]]);
  const names = cols.trim() === "*" ? Object.keys(data[0] || {}) : cols.split(",").map(c => c.trim());
  if (data[0] && names.some(c => !(c in data[0]))) return out.innerHTML = `<p class="err">Unknown column in select list.</p>`;
  out.innerHTML = table(names, rows.map(r => names.map(c => esc(r[c]))));
}
$("#runSql").addEventListener("click", runSql);

render();
