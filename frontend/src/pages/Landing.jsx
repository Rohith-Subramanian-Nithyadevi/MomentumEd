import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

// Sample class shown in the hero. Each row is one period across the week.
const PERIODS = [
    ['Java', 'Maths', 'Networks', 'Java', 'Databases'],
    ['Maths', 'Java', 'Databases', 'Networks', 'Maths'],
    null,
    ['Networks', 'Databases', 'Java', 'Maths', 'Networks'],
    ['Databases', 'Networks', 'Maths', 'Databases', 'Java'],
];

const SUBJECTS = {
    Java: {
        material: 'Interfaces and abstract classes, lecture notes',
        assignment: 'Build a parking lot with inheritance',
        doubt: 'Why can’t I create an object of an interface?',
        answer: 'An interface has no constructor. Create a class that implements it.',
    },
    Maths: {
        material: 'Eigenvalues, worked examples',
        assignment: 'Problem sheet 4, questions 1 to 10',
        doubt: 'Can two different matrices share eigenvalues?',
        answer: 'Yes. Similar matrices always do.',
    },
    Networks: {
        material: 'Subnetting cheat sheet',
        assignment: 'Capture and label a TCP handshake',
        doubt: 'What happens if the final ACK is lost?',
        answer: 'The server resends its SYN-ACK until it hears back or gives up.',
    },
    Databases: {
        material: 'Normal forms, with one table taken to 3NF',
        assignment: 'Design a schema for the college library',
        doubt: 'When is it fine to leave a table in 2NF?',
        answer: 'When reads matter most and you accept some repeated data.',
    },
};

const ROLES = [
    { name: 'Class advisors', does: ['Create the classroom and share its code', 'Publish the weekly timetable', 'Post announcements and run polls', 'Manage who is in the class'] },
    { name: 'Teachers', does: ['Get a folder for the subject they teach', 'Add study materials', 'Set assignments with a due date', 'See every submission in one place'] },
    { name: 'Students', does: ['Find notes and deadlines by subject', 'Hand in work with a link', 'Ask doubts and answer classmates', 'Vote in class polls'] },
];

const STEPS = [
    { title: 'An advisor creates the class', text: 'MomentumEd gives the class its own six-character code.' },
    { title: 'Teachers join and name their subject', text: 'Each subject gets a folder for materials, assignments and doubts.' },
    { title: 'Students join with the same code', text: 'The timetable and every subject are there when they open the class.' },
];

const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-slate-900';

const Timetable = () => {
    const [cell, setCell] = useState({ day: 0, period: 0 });
    const subject = PERIODS[cell.period][cell.day];
    const info = SUBJECTS[subject];

    return (
        <div className="grid lg:grid-cols-[1.55fr_1fr] bg-white rounded-3xl overflow-hidden">
            <div className="p-4 sm:p-8">
                <p className="text-slate-600 mb-4">A sample week. Pick a period to open its subject.</p>
                <table className="w-full table-fixed border-separate border-spacing-1 sm:border-spacing-1.5">
                    <caption className="sr-only">Sample class timetable</caption>
                    <thead>
                        <tr>{DAYS.map((d) => <th key={d} scope="col" className="pb-1 text-sm font-medium text-slate-600">{d}</th>)}</tr>
                    </thead>
                    <tbody>
                        {PERIODS.map((row, period) => row ? (
                            <tr key={period}>
                                {row.map((name, day) => {
                                    const picked = day === cell.day && period === cell.period;
                                    const tone = picked ? 'bg-slate-900 text-white'
                                        : name === subject ? 'bg-brand-500 text-slate-900'
                                        : 'bg-brand-100 text-slate-700 hover:bg-brand-200';
                                    return (
                                        <td key={day} className="p-0">
                                            <button
                                                type="button"
                                                aria-pressed={picked}
                                                aria-label={`${name}, ${DAYS[day]}, period ${period > 2 ? period : period + 1}`}
                                                onClick={() => setCell({ day, period })}
                                                className={`w-full h-12 sm:h-14 rounded-lg text-[11px] sm:text-sm font-medium transition-colors ${tone} ${focus}`}
                                            >
                                                {name}
                                            </button>
                                        </td>
                                    );
                                })}
                            </tr>
                        ) : (
                            <tr key={period}><td colSpan={5} className="py-1 text-center text-sm text-slate-500">Break</td></tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="bg-slate-900 text-white p-6 sm:p-8" aria-live="polite">
                <h2 className="text-3xl font-semibold mb-6">{subject}</h2>
                <dl className="space-y-5">
                    <div>
                        <dt className="text-brand-500 text-sm">Study material</dt>
                        <dd className="mt-1">{info.material}</dd>
                    </div>
                    <div>
                        <dt className="text-brand-500 text-sm">Assignment due Friday</dt>
                        <dd className="mt-1">{info.assignment}</dd>
                    </div>
                    <div>
                        <dt className="text-brand-500 text-sm">Latest doubt</dt>
                        <dd className="mt-1">{info.doubt}</dd>
                        <dd className="mt-2 pl-3 border-l-2 border-brand-500 text-slate-300">{info.answer}</dd>
                    </div>
                </dl>
            </div>
        </div>
    );
};

const Landing = () => {
    const { user } = useContext(AuthContext);
    const primary = user ? { to: '/dashboard', label: 'Open dashboard' } : { to: '/register', label: 'Create an account' };

    return (
        <div className="min-h-screen bg-white font-sans text-slate-900">
            <div className="bg-brand-500">
                <header className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
                    <Link to="/" className={`text-xl font-bold rounded ${focus}`}>MomentumEd</Link>
                    {!user && <Link to="/login" className={`py-2 font-medium underline-offset-4 hover:underline rounded ${focus}`}>Log in</Link>}
                </header>

                <main className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-16 pb-16 sm:pb-24">
                    <h1 className="text-5xl sm:text-7xl font-semibold leading-[1.02] tracking-tight max-w-4xl">
                        Everything your class needs, by period.
                    </h1>
                    <p className="mt-6 text-lg sm:text-xl max-w-2xl text-slate-800">
                        MomentumEd is one classroom for advisors, teachers and students. Notes, assignments and doubts sit
                        inside the subject they belong to, next to the week’s timetable.
                    </p>
                    <Link to={primary.to} className={`mt-8 mb-14 inline-block bg-slate-900 text-white font-medium px-7 py-4 rounded-xl hover:bg-slate-700 transition-colors ${focus}`}>
                        {primary.label}
                    </Link>
                    <Timetable />
                </main>
            </div>

            <section className="max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
                <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight max-w-2xl">Each person sees the part that is theirs.</h2>
                <div className="mt-12 grid md:grid-cols-3 gap-10">
                    {ROLES.map((role) => (
                        <div key={role.name}>
                            <h3 className="text-xl font-semibold pb-4 border-b-4 border-brand-500">{role.name}</h3>
                            <ul className="mt-2 divide-y divide-brand-200">
                                {role.does.map((item) => <li key={item} className="py-3 text-slate-700">{item}</li>)}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>

            <section className="bg-brand-100">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-2 gap-14 items-center">
                    <div>
                        <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight">One code brings everyone in.</h2>
                        <ol className="mt-10 space-y-7">
                            {STEPS.map((step, i) => (
                                <li key={step.title} className="flex gap-5">
                                    <span className="text-2xl font-semibold text-brand-700 w-6 shrink-0" aria-hidden="true">{i + 1}</span>
                                    <div>
                                        <h3 className="text-lg font-semibold">{step.title}</h3>
                                        <p className="mt-1 text-slate-700">{step.text}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <p className="mt-8 text-slate-700">Teacher and advisor accounts are approved by an admin before they can sign in.</p>
                    </div>
                    <div className="flex gap-1.5 sm:gap-2" role="img" aria-label="Example class code K7P2XQ">
                        {'K7P2XQ'.split('').map((c) => (
                            <span key={c} className="flex-1 aspect-[3/4] rounded-lg bg-slate-900 text-white grid place-items-center text-3xl sm:text-5xl font-semibold">{c}</span>
                        ))}
                    </div>
                </div>
            </section>

            <footer className="max-w-6xl mx-auto px-5 sm:px-8 py-12 flex flex-wrap items-center justify-between gap-6">
                <p className="text-xl font-semibold">{user ? 'Your classes are waiting.' : 'Bring your class to MomentumEd.'}</p>
                <Link to={primary.to} className={`bg-brand-500 font-medium px-6 py-3 rounded-xl hover:bg-brand-300 transition-colors ${focus}`}>{primary.label}</Link>
            </footer>
        </div>
    );
};

export default Landing;
