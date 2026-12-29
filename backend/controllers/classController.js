const ClassGroup = require('../models/ClassGroup');
const User = require('../models/User');
const { isAdvisorOf, isMember, teachesSubject, canModerate } = require('../utils/classAccess');

// Helper function to generate a random 6-character code
const generateGroupCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
};

// @desc    Create a new class (Advisors only)
// @route   POST /api/classes
exports.createClass = async (req, res) => {
    try {
        const existingClass = await ClassGroup.findOne({ advisor: req.user._id });
        if (existingClass) {
            return res.status(400).json({ message: 'Class Advisors are restricted to managing only one class.' });
        }
        const { className} = req.body;

        // Generate a unique 6-character group code
        let groupCode = generateGroupCode();
        // Ensure it's completely unique in the database
        while (await ClassGroup.findOne({ groupCode })) {
            groupCode = generateGroupCode();
        }

        const newClass = await ClassGroup.create({
            className,
            groupCode,
            advisor: req.user._id
        });

        // Add this class to the Advisor's enrolled list
        await User.findByIdAndUpdate(req.user._id, {
            $push: { enrolledClasses: newClass._id }
        });

        res.status(201).json(newClass);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Join a class using a group code
// @route   POST /api/classes/join
exports.joinClass = async (req, res) => {
    try {
        // We now accept an optional teacherSubject from the frontend
        const { groupCode, teacherSubject } = req.body;
        if (typeof groupCode !== 'string') return res.status(400).json({ message: 'Group code is required.' });
        const classGroup = await ClassGroup.findOne({ groupCode: groupCode.trim().toUpperCase() });

        if (!classGroup) {
            return res.status(404).json({ message: 'Invalid Group Code.' });
        }

        const user = await User.findById(req.user._id);
        if (user.enrolledClasses.includes(classGroup._id)) {
            return res.status(400).json({ message: 'You are already in this class.' });
        }

        // Logic based on Role
        if (req.user.role === 'student') {
            classGroup.students.push(req.user._id);
            
        } else if (req.user.role === 'teacher') {
            // Force teachers to provide a subject so we can create their folder
            if (!teacherSubject) {
                return res.status(400).json({ message: 'Teachers must specify a subject to create their folder.' });
            }
            classGroup.teachers.push({ user: req.user._id, subjectName: teacherSubject });
            
        } else if (req.user.role === 'advisor') {
            // If an advisor joins another class, give them a generic folder
            classGroup.teachers.push({ user: req.user._id, subjectName: 'Advisor General' });
        }

        await classGroup.save();

        user.enrolledClasses.push(classGroup._id);
        await user.save();

        res.status(200).json({ message: `Successfully joined ${classGroup.className}!`, classGroup });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Get all classes the user is enrolled in/managing
// @route   GET /api/classes/my-classes
exports.getMyClasses = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate('enrolledClasses');
        res.status(200).json(user.enrolledClasses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Get single class details by ID
// @route   GET /api/classes/:id
exports.getClassById = async (req, res) => {
    try {
        if (!isMember(req.params.id, req.user)) return res.status(403).json({ message: 'You are not in this class.' });
        const classGroup = await ClassGroup.findById(req.params.id)
            .populate('advisor', 'name email')
            .populate('teachers.user', 'name email phone gender')
            .populate('announcements.postedBy', 'name role')
            .populate('announcements.pollOptions.votes', 'name rollNo role');

        if (!classGroup) return res.status(404).json({ message: 'Class not found' });
        res.json(classGroup);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Delete a class (Advisor only)
// @route   DELETE /api/classes/:id
exports.deleteClass = async (req, res) => {
    try {
        const classGroup = await ClassGroup.findById(req.params.id);
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });

        // Ensure only the advisor who created it can delete it
        if (classGroup.advisor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only the Class Advisor can delete this class.' });
        }

        await classGroup.deleteOne();
        await User.updateMany({ enrolledClasses: classGroup._id }, { $pull: { enrolledClasses: classGroup._id } });
        res.status(200).json({ message: 'Class deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Upload material to a subject folder (Teachers only)
// @route   POST /api/classes/:id/materials
exports.uploadMaterial = async (req, res) => {
    try {
        const { title, fileUrl, folderSubject } = req.body;
        const classGroup = await ClassGroup.findById(req.params.id);
        
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });

        if (!teachesSubject(classGroup, req.user, folderSubject)) {
            return res.status(403).json({ message: 'Only the subject teacher can add materials.' });
        }

        classGroup.materials.push({
            title,
            fileUrl,
            uploadedBy: req.user._id,
            folderSubject
        });

        await classGroup.save();
        res.status(201).json({ message: 'Material added successfully!', classGroup });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Delete a material
// @route   DELETE /api/classes/:id/materials/:materialId
exports.deleteMaterial = async (req, res) => {
    try {
        const classGroup = await ClassGroup.findById(req.params.id);
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });
        const material = classGroup.materials.id(req.params.materialId);
        if (!material) return res.status(404).json({ message: 'Material not found' });
        if (!canModerate(classGroup, req.user, material.folderSubject)) {
            return res.status(403).json({ message: 'You cannot delete this material.' });
        }
        material.deleteOne();
        await classGroup.save();
        res.json({ message: 'Material deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Update dynamic class timetable (Advisor only)
// @route   PUT /api/classes/:id/timetable
exports.updateTimetable = async (req, res) => {
    try {
        const classGroup = await ClassGroup.findById(req.params.id);
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });
        
        if (!isAdvisorOf(classGroup, req.user)) {
            return res.status(403).json({ message: 'Not authorized to update timetable' });
        }

        // Save the structured grid data
        classGroup.timetableData = req.body.timetableData;
        await classGroup.save();
        res.json({ message: 'Timetable saved successfully', timetableData: classGroup.timetableData });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all students enrolled in a specific class
// @route   GET /api/classes/:id/students
exports.getClassStudents = async (req, res) => {
    try {
        if (req.user.role === 'student' || !isMember(req.params.id, req.user)) {
            return res.status(403).json({ message: 'Only class faculty can view the roster.' });
        }
        const students = await User.find({ 
            role: 'student', 
            enrolledClasses: req.params.id 
        }).select('-password'); // 👈 Changed to '-password' so it safely sends all profile info
        
        res.json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Remove a student or teacher from the class
// @route   DELETE /api/classes/:id/remove-user/:userId
exports.removeUserFromClass = async (req, res) => {
    try {
        const { id, userId } = req.params;
        const classGroup = await ClassGroup.findById(id);
        
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });
        if (!isAdvisorOf(classGroup, req.user)) {
            return res.status(403).json({ message: 'Only the Advisor can remove users.' });
        }

        // 1. Remove the class from the user's enrolledClasses
        await User.findByIdAndUpdate(userId, { $pull: { enrolledClasses: id } });

        // 2. Remove them from the class's own lists
        classGroup.students.pull(userId);
        classGroup.teachers = classGroup.teachers.filter(t => String(t.user) !== userId);
        await classGroup.save();

        res.json({ message: 'User successfully removed from the class.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Create an announcement or poll (Advisor Only)
// @route   POST /api/classes/:id/announcements
exports.createAnnouncement = async (req, res) => {
    try {
        const { title, content, isPoll, pollOptions } = req.body;
        const classGroup = await ClassGroup.findById(req.params.id);
        
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });
        if (!isAdvisorOf(classGroup, req.user)) {
            return res.status(403).json({ message: 'Only advisors can post announcements' });
        }

        // Format poll options if it's a poll
        const formattedOptions = isPoll ? pollOptions.map(opt => ({ optionText: opt, votes: [] })) : [];

        // unshift puts the newest announcement at the top of the array
        classGroup.announcements.unshift({
            title, content, postedBy: req.user._id, isPoll, pollOptions: formattedOptions
        });

        await classGroup.save();
        res.status(201).json({ message: 'Announcement posted' });
    } catch (error) { res.status(500).json({ message: error.message }); }
};

// @desc    Vote on a poll
// @route   POST /api/classes/:id/announcements/:announcementId/vote
exports.voteOnPoll = async (req, res) => {
    try {
        const { id, announcementId } = req.params;
        const { optionId } = req.body;
        if (!isMember(id, req.user)) return res.status(403).json({ message: 'You are not in this class.' });
        const classGroup = await ClassGroup.findById(id);
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });

        const announcement = classGroup.announcements.id(announcementId);
        if (!announcement || !announcement.isPoll) return res.status(404).json({ message: 'Poll not found' });

        const selectedOption = announcement.pollOptions.id(optionId);
        if (!selectedOption) return res.status(404).json({ message: 'Option not found' });

        // Remove the user's previous vote from all options (so they can only vote once)
        announcement.pollOptions.forEach(opt => {
            opt.votes = opt.votes.filter(userId => userId.toString() !== req.user._id.toString());
        });

        // Add the new vote to the selected option
        selectedOption.votes.push(req.user._id);

        await classGroup.save();
        res.json({ message: 'Vote recorded' });
    } catch (error) { res.status(500).json({ message: error.message }); }
};

// @desc    Delete an announcement (Advisor Only)
// @route   DELETE /api/classes/:id/announcements/:announcementId
exports.deleteAnnouncement = async (req, res) => {
    try {
        const classGroup = await ClassGroup.findById(req.params.id);
        if (!classGroup) return res.status(404).json({ message: 'Class not found' });
        if (!isAdvisorOf(classGroup, req.user)) {
            return res.status(403).json({ message: 'Only the Advisor can delete announcements.' });
        }
        classGroup.announcements.pull(req.params.announcementId);
        await classGroup.save();
        res.json({ message: 'Announcement deleted' });
    } catch (error) { res.status(500).json({ message: error.message }); }
};