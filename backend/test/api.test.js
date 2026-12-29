const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret';
const app = require('../app');
const User = require('../models/User');
const ensureAdmin = require('../utils/ensureAdmin');

let mongo;
const tokens = {};
const ids = {};
let classId;

const call = (method, url, who, body) => {
    const r = request(app)[method](`/api${url}`);
    if (who) r.set('Authorization', `Bearer ${tokens[who]}`);
    return r.send(body);
};

const signUp = async (name, role) => {
    const email = `${name}@example.com`;
    const reg = await call('post', '/auth/register', null, { name, email, password: 'test-pass-1', role });
    assert.equal(reg.status, 201);
    tokens[name] = reg.body.token;
    ids[name] = reg.body._id;
};

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    process.env.ADMIN_EMAIL = 'root@example.com';
    process.env.ADMIN_PASSWORD = 'test-admin-1';
    await ensureAdmin();
    await ensureAdmin();
    const res = await call('post', '/auth/login', null, { email: 'root@example.com', password: 'test-admin-1' });
    assert.equal(res.status, 200);
    tokens.admin = res.body.token;

    for (const [n, r] of [['asha', 'advisor'], ['tara', 'teacher'], ['sam', 'student'], ['sid', 'student'], ['eve', 'student']]) {
        await signUp(n, r);
    }
});

after(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
});

test('admin is created once from the environment', async () => {
    assert.equal(await User.countDocuments({ role: 'admin' }), 1);
});

test('the old hardcoded admin login no longer works, and admins cannot self-register', async () => {
    const login = await call('post', '/auth/login', null, { email: 'admin@gmail.com', password: 'anything' });
    assert.equal(login.status, 401);
    const reg = await call('post', '/auth/register', null, { name: 'x', email: 'x@example.com', password: 'p', role: 'admin' });
    assert.equal(reg.status, 403);
});

test('login rejects query objects', async () => {
    const res = await call('post', '/auth/login', null, { email: { $ne: null }, password: 'x' });
    assert.equal(res.status, 400);
});

test('unverified faculty are blocked until the admin approves them', async () => {
    assert.equal((await call('get', '/classes/my-classes', 'tara')).status, 403);
    assert.equal((await call('get', '/admin/unverified', 'sam')).status, 403);
    const queue = await call('get', '/admin/unverified', 'admin');
    assert.equal(queue.body.length, 2);
    for (const u of queue.body) assert.equal((await call('put', `/admin/verify/${u._id}`, 'admin')).status, 200);
    assert.equal((await call('get', '/classes/my-classes', 'tara')).status, 200);
});

test('advisor creates a class and people join with the code', async () => {
    assert.equal((await call('post', '/classes', 'sam', { className: 'Nope' })).status, 403);
    const made = await call('post', '/classes', 'asha', { className: 'CSE B' });
    assert.equal(made.status, 201);
    classId = made.body._id;
    const groupCode = made.body.groupCode.toLowerCase();
    assert.equal((await call('post', '/classes/join', 'tara', { groupCode })).status, 400);
    assert.equal((await call('post', '/classes/join', 'tara', { groupCode, teacherSubject: 'Java' })).status, 200);
    for (const s of ['sam', 'sid']) assert.equal((await call('post', '/classes/join', s, { groupCode })).status, 200);
    assert.equal((await call('get', `/classes/${classId}`, 'sam')).status, 200);
    assert.equal((await call('get', `/classes/${classId}`, 'eve')).status, 403);
    assert.equal((await call('get', `/classes/${classId}/students`, 'sam')).status, 403);
    assert.equal((await call('get', `/classes/${classId}/students`, 'tara')).body.length, 2);
});

test('materials: subject teacher adds, students cannot add or delete', async () => {
    const body = { title: 'Notes', fileUrl: 'https://example.com/n.pdf', folderSubject: 'Java' };
    assert.equal((await call('post', `/classes/${classId}/materials`, 'sam', body)).status, 403);
    const ok = await call('post', `/classes/${classId}/materials`, 'tara', body);
    assert.equal(ok.status, 201);
    const mat = ok.body.classGroup.materials[0]._id;
    assert.equal((await call('delete', `/classes/${classId}/materials/${mat}`, 'sam')).status, 403);
    assert.equal((await call('delete', `/classes/${classId}/materials/${mat}`, 'asha')).status, 200);
});

test('assignments: private submissions, resubmitting replaces, moderated delete', async () => {
    const body = { classId, subjectFolder: 'Java', title: 'A1', description: 'd', dueDate: '2030-01-01' };
    assert.equal((await call('post', '/assignments', 'sam', body)).status, 403);
    const { body: a } = await call('post', '/assignments', 'tara', body);
    assert.equal((await call('post', `/assignments/${a._id}/submit`, 'eve', { fileUrl: 'https://e.com' })).status, 403);
    for (const s of ['sam', 'sid', 'sam']) {
        assert.equal((await call('post', `/assignments/${a._id}/submit`, s, { fileUrl: `https://e.com/${s}` })).status, 200);
    }
    const mine = await call('get', `/assignments/${classId}/Java`, 'sam');
    assert.deepEqual(mine.body[0].submissions.map((s) => s.student.name), ['sam']);
    assert.equal((await call('get', `/assignments/${classId}/Java`, 'tara')).body[0].submissions.length, 2);
    assert.equal((await call('delete', `/assignments/${a._id}`, 'sam')).status, 403);
    assert.equal((await call('delete', `/assignments/${a._id}`, 'tara')).status, 200);
});

test('doubts: ask, feed, answer, reply, delete rules', async () => {
    const { body: d } = await call('post', '/doubts', 'sam', { classId, subjectFolder: 'Java', title: 'Q', description: 'why?' });
    assert.equal((await call('get', '/doubts', 'sid')).body[0].classGroup.className, 'CSE B');
    assert.equal((await call('get', '/doubts', 'eve')).body.length, 0);
    assert.equal((await call('post', `/doubts/${d._id}/answers`, 'eve', { text: 'x' })).status, 403);
    const ans = (await call('post', `/doubts/${d._id}/answers`, 'tara', { text: 'because' })).body.answers[0]._id;
    assert.equal((await call('post', `/doubts/${d._id}/answers/${ans}/replies`, 'sam', { text: 'thanks' })).status, 201);
    assert.equal((await call('delete', `/doubts/${d._id}/answers/${ans}`, 'sid')).status, 403);
    assert.equal((await call('delete', `/doubts/${d._id}`, 'sid')).status, 403);
    assert.equal((await call('delete', `/doubts/${d._id}/answers/${ans}`, 'tara')).status, 200);
    assert.equal((await call('delete', `/doubts/${d._id}`, 'sam')).status, 200);
});

test('polls count one vote per person and only the advisor deletes', async () => {
    const post = { title: 'Trip', content: 'Where?', isPoll: true, pollOptions: ['A', 'B'] };
    assert.equal((await call('post', `/classes/${classId}/announcements`, 'sam', post)).status, 403);
    assert.equal((await call('post', `/classes/${classId}/announcements`, 'asha', post)).status, 201);
    const ann = (await call('get', `/classes/${classId}`, 'sam')).body.announcements[0];
    for (const o of ann.pollOptions) {
        assert.equal((await call('post', `/classes/${classId}/announcements/${ann._id}/vote`, 'sam', { optionId: o._id })).status, 200);
    }
    const after = (await call('get', `/classes/${classId}`, 'sam')).body.announcements[0];
    assert.deepEqual(after.pollOptions.map((o) => o.votes.length), [0, 1]);
    assert.equal((await call('delete', `/classes/${classId}/announcements/${ann._id}`, 'sam')).status, 403);
    assert.equal((await call('delete', `/classes/${classId}/announcements/${ann._id}`, 'asha')).status, 200);
});

test('timetable, removing people, and deleting accounts and classes', async () => {
    const timetableData = { Monday: ['Java', 'BREAK'] };
    assert.equal((await call('put', `/classes/${classId}/timetable`, 'tara', { timetableData })).status, 403);
    assert.equal((await call('put', `/classes/${classId}/timetable`, 'asha', { timetableData })).status, 200);
    assert.equal((await call('delete', `/classes/${classId}/remove-user/${ids.sid}`, 'asha')).status, 200);
    assert.equal((await call('get', `/classes/${classId}`, 'sid')).status, 403);
    assert.equal((await call('delete', '/users/delete-account', 'admin')).status, 403);
    assert.equal((await call('delete', '/users/delete-account', 'asha')).status, 400);
    assert.equal((await call('delete', '/users/delete-account', 'tara')).status, 200);
    assert.equal((await call('get', `/classes/${classId}`, 'sam')).body.teachers.length, 0);
    assert.equal((await call('get', '/users/profile', 'tara')).status, 401);
    assert.equal((await call('delete', `/classes/${classId}`, 'sam')).status, 403);
    assert.equal((await call('delete', `/classes/${classId}`, 'asha')).status, 200);
    assert.equal((await call('get', '/classes/my-classes', 'sam')).body.length, 0);
});
