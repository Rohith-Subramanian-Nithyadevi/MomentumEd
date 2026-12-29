const Doubt = require('../models/Doubt');
const ClassGroup = require('../models/ClassGroup');
const { same, isMember, canModerate } = require('../utils/classAccess');

const withPeople = (query) => query
    .populate('postedBy', 'name role')
    .populate('answers.answeredBy', 'name role')
    .populate('answers.replies.repliedBy', 'name role')
    .sort({ createdAt: -1 });

// Loads a doubt the user is allowed to see, or sends the error response and returns null
const loadDoubt = async (id, req, res) => {
    const doubt = await Doubt.findById(id);
    if (!doubt) {
        res.status(404).json({ message: 'Doubt not found' });
        return null;
    }
    if (!isMember(doubt.classGroup, req.user)) {
        res.status(403).json({ message: 'You are not in this class.' });
        return null;
    }
    return doubt;
};

const mayRemove = async (doubt, author, user) => {
    if (same(author, user)) return true;
    const classGroup = await ClassGroup.findById(doubt.classGroup);
    return Boolean(classGroup) && canModerate(classGroup, user, doubt.subjectFolder);
};

// @desc    Get doubts from every class the user is in
// @route   GET /api/doubts
exports.getMyDoubts = async (req, res) => {
    try {
        const doubts = await withPeople(Doubt.find({ classGroup: { $in: req.user.enrolledClasses } }))
            .populate('classGroup', 'className')
            .limit(100);
        res.json(doubts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get doubts for a specific class and subject
// @route   GET /api/doubts/:classId/:subjectFolder
exports.getDoubtsBySubject = async (req, res) => {
    try {
        const { classId, subjectFolder } = req.params;
        if (!isMember(classId, req.user)) return res.status(403).json({ message: 'You are not in this class.' });
        res.json(await withPeople(Doubt.find({ classGroup: classId, subjectFolder })));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a new doubt inside a subject folder
// @route   POST /api/doubts
exports.createDoubt = async (req, res) => {
    try {
        const { classId, subjectFolder, title, description, referenceUrl } = req.body;
        if (!isMember(classId, req.user)) return res.status(403).json({ message: 'You are not in this class.' });
        const doubt = await Doubt.create({
            classGroup: classId, subjectFolder, title, description, referenceUrl, postedBy: req.user._id
        });
        res.status(201).json(doubt);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Answer a doubt
// @route   POST /api/doubts/:id/answers
exports.answerDoubt = async (req, res) => {
    try {
        const doubt = await loadDoubt(req.params.id, req, res);
        if (!doubt) return;
        const { text, referenceUrl } = req.body;
        doubt.answers.push({ text, referenceUrl, answeredBy: req.user._id });
        await doubt.save();
        res.status(201).json(doubt);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add a reply to a specific answer
// @route   POST /api/doubts/:doubtId/answers/:answerId/replies
exports.replyToAnswer = async (req, res) => {
    try {
        const doubt = await loadDoubt(req.params.doubtId, req, res);
        if (!doubt) return;
        const answer = doubt.answers.id(req.params.answerId);
        if (!answer) return res.status(404).json({ message: 'Answer not found' });
        answer.replies.push({ text: req.body.text, repliedBy: req.user._id });
        await doubt.save();
        res.status(201).json(doubt);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a doubt (its author, the subject teacher or the class advisor)
// @route   DELETE /api/doubts/:id
exports.deleteDoubt = async (req, res) => {
    try {
        const doubt = await loadDoubt(req.params.id, req, res);
        if (!doubt) return;
        if (!(await mayRemove(doubt, doubt.postedBy, req.user))) {
            return res.status(403).json({ message: 'You cannot delete this doubt.' });
        }
        await doubt.deleteOne();
        res.json({ message: 'Doubt deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete an answer (its author, the subject teacher or the class advisor)
// @route   DELETE /api/doubts/:doubtId/answers/:answerId
exports.deleteAnswer = async (req, res) => {
    try {
        const doubt = await loadDoubt(req.params.doubtId, req, res);
        if (!doubt) return;
        const answer = doubt.answers.id(req.params.answerId);
        if (!answer) return res.status(404).json({ message: 'Answer not found' });
        if (!(await mayRemove(doubt, answer.answeredBy, req.user))) {
            return res.status(403).json({ message: 'You cannot delete this answer.' });
        }
        answer.deleteOne();
        await doubt.save();
        res.json({ message: 'Answer deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
