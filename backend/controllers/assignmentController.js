const Assignment = require('../models/Assignment');
const ClassGroup = require('../models/ClassGroup');
const { same, isMember, teachesSubject, canModerate } = require('../utils/classAccess');

// @desc    Get assignments for a specific subject folder
// @route   GET /api/assignments/:classId/:subjectFolder
exports.getAssignmentsBySubject = async (req, res) => {
    try {
        const { classId, subjectFolder } = req.params;
        if (!isMember(classId, req.user)) return res.status(403).json({ message: 'You are not in this class.' });

        const assignments = await Assignment.find({ classGroup: classId, subjectFolder })
            .populate('createdBy', 'name role')
            .populate('submissions.student', 'name rollNo email')
            .sort({ dueDate: 1 })
            .lean();

        // Students only see their own submission
        if (req.user.role === 'student') {
            assignments.forEach((a) => {
                a.submissions = a.submissions.filter((s) => same(s.student, req.user));
            });
        }
        res.json(assignments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a new assignment (teacher of that subject)
// @route   POST /api/assignments
exports.createAssignment = async (req, res) => {
    try {
        const { classId, subjectFolder, title, description, referenceUrl, dueDate } = req.body;
        const classGroup = await ClassGroup.findById(classId);
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });
        if (!teachesSubject(classGroup, req.user, subjectFolder)) {
            return res.status(403).json({ message: 'Only the subject teacher can create assignments.' });
        }

        const assignment = await Assignment.create({
            classGroup: classId, subjectFolder, title, description, referenceUrl, dueDate, createdBy: req.user._id
        });
        res.status(201).json(assignment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Submit work for an assignment (students in the class)
// @route   POST /api/assignments/:id/submit
exports.submitAssignment = async (req, res) => {
    try {
        const { fileUrl } = req.body;
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
        if (req.user.role !== 'student' || !isMember(assignment.classGroup, req.user)) {
            return res.status(403).json({ message: 'Only students in this class can submit work.' });
        }

        const existing = assignment.submissions.find((s) => same(s.student, req.user));
        if (existing) {
            existing.fileUrl = fileUrl;
            existing.submittedAt = Date.now();
        } else {
            assignment.submissions.push({ student: req.user._id, fileUrl });
        }

        await assignment.save();
        res.json({ message: 'Assignment submitted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete an assignment (class advisor or subject teacher)
// @route   DELETE /api/assignments/:id
exports.deleteAssignment = async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
        const classGroup = await ClassGroup.findById(assignment.classGroup);
        if (!classGroup || !canModerate(classGroup, req.user, assignment.subjectFolder)) {
            return res.status(403).json({ message: 'You cannot delete this assignment.' });
        }
        await assignment.deleteOne();
        res.json({ message: 'Assignment deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
