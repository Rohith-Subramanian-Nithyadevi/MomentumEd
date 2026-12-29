import { useState, useEffect, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const field = 'w-full px-5 py-4 bg-brand-100 border-2 border-transparent rounded-2xl text-slate-800 text-sm focus:outline-none focus:bg-white focus:border-brand-500 transition-all duration-300';
const emptyForm = { classId: '', subjectFolder: '', title: '', description: '' };

const Doubts = () => {
    const { user } = useContext(AuthContext);
    const [doubts, setDoubts] = useState([]);
    const [classes, setClasses] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState('');
    const [answerInputs, setAnswerInputs] = useState({});
    const [isPosting, setIsPosting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const load = useCallback(async () => {
        try {
            const [doubtsRes, classesRes] = await Promise.all([api.get('/doubts'), api.get('/classes/my-classes')]);
            setDoubts(doubtsRes.data);
            setClasses(classesRes.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not load doubts. Check your connection and refresh.');
        } finally {
            setIsLoading(false);
        }
    }, []);

     
    useEffect(() => { load(); }, [load]);

    const subjects = [...new Set(classes.find((c) => c._id === form.classId)?.teachers.map((t) => t.subjectName) || [])];

    const handleAsk = async (e) => {
        e.preventDefault();
        setError('');
        setIsPosting(true);
        try {
            await api.post('/doubts', form);
            setForm({ ...form, title: '', description: '' });
            await load();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not post your doubt. Try again.');
        } finally {
            setIsPosting(false);
        }
    };

    const handleAnswer = async (e, doubtId) => {
        e.preventDefault();
        setError('');
        try {
            await api.post(`/doubts/${doubtId}/answers`, { text: answerInputs[doubtId] });
            setAnswerInputs({ ...answerInputs, [doubtId]: '' });
            await load();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not post your answer. Try again.');
        }
    };

    return (
        <div className="min-h-screen bg-brand-100 font-sans pb-20">
            <nav className="bg-white border-b border-brand-200 sticky top-0 z-10 px-6 py-4">
                <div className="max-w-4xl mx-auto flex justify-between items-center">
                    <Link to="/dashboard" className="text-brand-600 font-bold hover:text-slate-800 transition-colors">Back to Dashboard</Link>
                    <h2 className="text-xl font-bold text-slate-800">Doubt Center</h2>
                </div>
            </nav>

            <div className="max-w-4xl mx-auto px-6 pt-10">
                <header className="mb-10">
                    <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Doubts from all your classes</h1>
                    <p className="text-slate-500">Ask a question, or help a classmate with theirs.</p>
                </header>

                {error && <div role="alert" className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm border border-red-100">{error}</div>}

                {user?.role === 'student' && classes.length > 0 && (
                    <form onSubmit={handleAsk} className="bg-white p-6 md:p-8 rounded-[32px] border border-brand-200 mb-12 flex flex-col gap-4">
                        <h3 className="text-xl font-bold text-slate-800">Ask a new doubt</h3>
                        <div className="grid md:grid-cols-2 gap-4">
                            <select aria-label="Class" required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value, subjectFolder: '' })} className={field}>
                                <option value="">Choose a class</option>
                                {classes.map((c) => <option key={c._id} value={c._id}>{c.className}</option>)}
                            </select>
                            <select aria-label="Subject" required disabled={!subjects.length} value={form.subjectFolder} onChange={(e) => setForm({ ...form, subjectFolder: e.target.value })} className={field}>
                                <option value="">{form.classId && !subjects.length ? 'No teachers have joined this class yet' : 'Choose a subject'}</option>
                                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <input type="text" aria-label="Title" placeholder="Short title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className={field} />
                        <textarea aria-label="Description" placeholder="What have you tried, and where did you get stuck?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="4" required className={field} />
                        <button type="submit" disabled={isPosting} className="self-end px-8 py-4 bg-brand-500 text-slate-900 font-bold rounded-2xl hover:bg-brand-400 transition-colors disabled:opacity-50">
                            {isPosting ? 'Posting...' : 'Post doubt'}
                        </button>
                    </form>
                )}

                {doubts.length === 0 ? (
                    <div className="bg-white/50 border-2 border-dashed border-brand-300 rounded-[32px] p-12 text-center text-slate-500">
                        {isLoading ? 'Loading doubts...' : classes.length ? 'No doubts yet.' : 'Join a classroom from the dashboard to see its doubts here.'}
                    </div>
                ) : (
                    <div className="space-y-6">
                        {doubts.map((doubt) => (
                            <article key={doubt._id} className="bg-white rounded-[32px] border border-brand-200 p-6 md:p-8">
                                <p className="text-sm text-slate-500 mb-2">
                                    <Link to={`/class/${doubt.classGroup?._id}`} className="text-brand-600 font-bold hover:underline">{doubt.classGroup?.className}</Link>, {doubt.subjectFolder}
                                </p>
                                <h3 className="text-xl font-bold text-slate-800 mb-2">{doubt.title}</h3>
                                <p className="text-slate-600 mb-3">{doubt.description}</p>
                                <p className="text-sm text-slate-500">Asked by {doubt.postedBy?.name || 'a former member'}</p>

                                <div className="mt-6 pt-6 border-t border-brand-100 space-y-3">
                                    {doubt.answers.map((ans) => (
                                        <div key={ans._id} className="bg-brand-100 p-4 rounded-2xl">
                                            <p className="text-slate-700 text-sm">{ans.text}</p>
                                            <p className="text-xs text-slate-500 mt-2">{ans.answeredBy?.name || 'Former member'}</p>
                                        </div>
                                    ))}
                                    {doubt.postedBy?._id !== user?._id && (
                                        <form onSubmit={(e) => handleAnswer(e, doubt._id)} className="flex gap-3">
                                            <input type="text" aria-label={`Answer ${doubt.title}`} placeholder="Write an answer" value={answerInputs[doubt._id] || ''} onChange={(e) => setAnswerInputs({ ...answerInputs, [doubt._id]: e.target.value })} required className="flex-1 min-w-0 px-5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500" />
                                            <button type="submit" className="px-6 py-3 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800">Answer</button>
                                        </form>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Doubts;
