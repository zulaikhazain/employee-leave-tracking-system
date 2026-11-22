'use client';

import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import {useRouter } from 'next/navigation';

export default function LoginPage () {
    const [email, setEmail] = useState ('');
    const [password, setPassword] = useState ('');
    const [fullName, setFullName] = useState ('');
    const [isSignUp, setIsSignUp] = useState (false);
    const [loading, setLoading] = useState (false);
    const [message, setMessage] = useState ('');
    const router = useRouter ();
    const supabase = createClient ();

    async function handleSubmit (e: React.FormEvent) {
        e.preventDefault ();
        setLoading (true);
        setMessage ('');

        if (isSignUp) {
            const { error } = await supabase.auth.signUp ({
                email,
                password,
                options: {
                    data: { full_name: fullName || email.split ('@') [0] },
                },
            });

            if (error) {
                setMessage (error.message);
            } else {
                setMessage ('Account Created! Switching to sign in');
                setIsSignUp (false);
            }
            } else {
                const {error} = await supabase.auth.signInWithPassword ({
                    email,
                    password,
                });

                if (error) {
                    setMessage (error.message);
                } else {
                    router.push ('/dashboard');
                    router.refresh ();
                }
            }
            setLoading (false);
        }

        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-slate-100">
                < form onSubmit={handleSubmit} className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
                <h1 className="mb-1 text-xl font-bold">{isSignUp ? 'Create Account' : 'Employee Sign In'} </h1>
                <p className = "mb-5 text-sm text-slate-400"> HR Leave Management System </p>

                {message && (
                    <div className="mb-4 rounded bg-slate-800 p-2.5 text-sm text-amber-400 border border-slate-700">
                    {message}
                    </div>
                )}

                {isSignUp && (
                    <div className= "mb-3">
                    <label className = "mb-1 block text-xs font-medium text-slate-300">Full Name </label>
                    <input
                    type = "text"
                    required
                    value = {fullName}
                    onChange= {(e) => setFullName(e.target.value)}
                    className = "w-full rounded border border border-slate-700 bg-slate-950 p-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="e.g. John Doe"
                    />
                    </div>
                )}

                <div className="mb-3">
                    <label className = "mb-1 block text-xs font-medium text-slate-300"> Work Email </label>
                    <input
                    type = "email"
                    required
                    value= {email}
                    onChange = {(e) => setEmail (e.target.value)}
                    className = "w-full rounded border border border-slate-700 bg-slate-950 p-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder = "johndoe@kodingnext.com"
                    />
                </div>

                <div className = "mb-5">
                    <label className="mb-1 block text-xs font-medium text-slate-300"> Password </label>
                    <input
                    type="password"
                    required
                    minLength = {8}
                    value = {password}
                    onChange= {(e) => setPassword (e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="********"
                    />
                </div>

                <button
                type="submit"
                disabled = {loading}
                className = "w-full rounded bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                    {loading ? 'Please Wait' : isSignUp ? 'Sign Up' : 'Sign In'}
                </button>

                <button
                type = "button"
                onClick = {() => { setIsSignUp(!isSignUp); setMessage (''); }}
                className="mt-4 w-full text-center text-xs text-slate-400 hover:text-white"
                >
                    {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Register"}
                </button>
                </form>
                </main>
        )
    }
