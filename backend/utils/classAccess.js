const same = (a, b) => String(a?._id || a) === String(b?._id || b);

const isAdvisorOf = (classGroup, user) => same(classGroup.advisor, user);

const teachesSubject = (classGroup, user, subject) =>
    classGroup.teachers.some((t) => same(t.user, user) && t.subjectName === subject);

// enrolledClasses is the source of truth: joining and creating add to it, removal takes away.
const isMember = (classId, user) =>
    user.role === 'admin' || user.enrolledClasses.some((id) => same(id, classId));

const canModerate = (classGroup, user, subject) =>
    user.role === 'admin' || isAdvisorOf(classGroup, user) || teachesSubject(classGroup, user, subject);

module.exports = { same, isAdvisorOf, teachesSubject, isMember, canModerate };
