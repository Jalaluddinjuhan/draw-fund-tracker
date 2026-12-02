import emailjs from '@emailjs/browser';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Sparkles, Send, Search, CheckSquare, Square } from 'lucide-react';

type MemberOption = {
  id: string;
  full_name: string | null;
  email: string | null;
  member_type: string | null;
};

export default function NoticeSender({ isAdmin }: { isAdmin: boolean }) {
  const [noticeText, setNoticeText] = useState('');
  const [targetGroup, setTargetGroup] = useState<'draw' | 'mutual' | 'all' | 'specific'>('draw');
  const [allMembers, setAllMembers] = useState<MemberOption[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      loadMembers();
    }
  }, [isAdmin]);

  const loadMembers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, member_type')
      .order('full_name', { ascending: true });

    if (!error && data) {
      setAllMembers(data);
    }
  };

  const toggleMember = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const filteredMembers = allMembers.filter(m => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.full_name || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q)
    );
  });

  const toggleSelectAllFiltered = () => {
    const ids = filteredMembers.map(m => m.id);
    const allChecked = ids.length > 0 && ids.every(id => selectedIds.includes(id));
    if (allChecked) {
      setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...ids])));
    }
  };

  const getRecipients = (): MemberOption[] => {
    if (targetGroup === 'specific') {
      return allMembers.filter(m => selectedIds.includes(m.id));
    }
    if (targetGroup === 'all') {
      return allMembers;
    }
    return allMembers.filter(m => m.member_type === targetGroup);
  };

  const handleSendNotice = async () => {
    if (!noticeText.trim()) {
      alert('দয়া করে নোটিশের লেখা লিখুন।');
      return;
    }

    const recipients = getRecipients().filter(m => m.email && m.email.trim() !== '');

    if (recipients.length === 0) {
      alert(
        targetGroup === 'specific'
          ? 'দয়া করে অন্তত ১ জন মেম্বার সিলেক্ট করুন (যার ইমেইল আছে)।'
          : 'কোনো মেম্বার পাওয়া যায়নি।'
      );
      return;
    }

    setSending(true);
    try {
      let successCount = 0;
      let failCount = 0;

      for (const member of recipients) {
        const templateParams = {
          to_email: member.email!.trim(),
          to_name: member.full_name || 'Member',
          message: noticeText,
          name: member.full_name || 'Member',
          email: member.email!.trim(),
        };

        try {
          await emailjs.send(
            'service_74ow6sm',
            'template_z8it6hm',
            templateParams,
            'SOirsDBfZZR5Khw4W'
          );
          successCount++;
        } catch (singleErr) {
          console.error(`Failed to send to ${member.email}:`, singleErr);
          failCount++;
        }
      }

      alert(
        `সফলভাবে ${successCount} জন মেম্বারের কাছে নোটিশ ইমেইল পাঠানো হয়েছে! ${
          failCount > 0 ? `(${failCount} টি ব্যর্থ হয়েছে)` : ''
        }`
      );
      setNoticeText('');
    } catch (err) {
      console.error('Error sending notice:', err);
      alert('ইমেইল পাঠাতে সমস্যা হয়েছে। কনসোল চেক করুন।');
    } finally {
      setSending(false);
    }
  };

  if (!isAdmin) return null;

  const isAllFilteredSelected =
    filteredMembers.length > 0 && filteredMembers.every(m => selectedIds.includes(m.id));

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm mt-6">
      <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-indigo-600" />
        মেম্বারদের জন্য নোটিশ পাঠান (Email)
      </h3>

      {/* Target Group Radio Options */}
      <div className="mb-4 flex flex-wrap items-center gap-6">
        <span className="text-sm font-medium text-slate-700">প্রাপক নির্বাচন করুন:</span>

        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input
            type="radio"
            name="targetGroup"
            value="draw"
            checked={targetGroup === 'draw'}
            onChange={() => setTargetGroup('draw')}
            className="text-indigo-600 focus:ring-indigo-500"
          />
          Draw Members
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input
            type="radio"
            name="targetGroup"
            value="mutual"
            checked={targetGroup === 'mutual'}
            onChange={() => setTargetGroup('mutual')}
            className="text-indigo-600 focus:ring-indigo-500"
          />
          Mutual Fund Members
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input
            type="radio"
            name="targetGroup"
            value="all"
            checked={targetGroup === 'all'}
            onChange={() => setTargetGroup('all')}
            className="text-indigo-600 focus:ring-indigo-500"
          />
          Everyone (সবাইকে)
        </label>

        <label className="flex items-center gap-2 text-sm font-semibold text-indigo-700 cursor-pointer">
          <input
            type="radio"
            name="targetGroup"
            value="specific"
            checked={targetGroup === 'specific'}
            onChange={() => setTargetGroup('specific')}
            className="text-indigo-600 focus:ring-indigo-500"
          />
          নির্দিষ্ট মেম্বার ({selectedIds.length} জন)
        </label>
      </div>

      {/* Specific Member Selection Box */}
      {targetGroup === 'specific' && (
        <div className="mb-4 p-4 rounded-xl border border-indigo-100 bg-slate-50 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="নাম বা ইমেইল লিখে খুঁজুন..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg inline-flex items-center gap-1.5"
            >
              {isAllFilteredSelected ? (
                <>
                  <CheckSquare className="w-4 h-4 text-indigo-600" />
                  <span>সব আনসিলেক্ট</span>
                </>
              ) : (
                <>
                  <Square className="w-4 h-4 text-slate-500" />
                  <span>সব সিলেক্ট</span>
                </>
              )}
            </button>
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-slate-200 bg-white border border-slate-200 rounded-lg">
            {filteredMembers.length === 0 ? (
              <p className="p-3 text-sm text-slate-500 text-center">কোনো মেম্বার পাওয়া যায়নি।</p>
            ) : (
              filteredMembers.map(member => {
                const checked = selectedIds.includes(member.id);
                return (
                  <label
                    key={member.id}
                    className="flex items-center justify-between px-3 py-2 text-sm hover:bg-indigo-50/50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member.id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div>
                        <span className="font-medium text-slate-800 uppercase">
                          {member.full_name || 'Unnamed'}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {member.email || 'ইমেইল নেই'}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {member.member_type || 'member'}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}

      <textarea
        value={noticeText}
        onChange={(e) => setNoticeText(e.target.value)}
        placeholder="এখানে আপনার নোটিশ লিখুন..."
        className="w-full p-3 border border-slate-300 rounded-lg mb-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-slate-700"
        rows={4}
      />

      <button
        onClick={handleSendNotice}
        disabled={sending}
        className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-2"
      >
        <Send className="w-4 h-4" />
        {sending ? 'পাঠানো হচ্ছে...' : 'ইমেইল পাঠান'}
      </button>
    </div>
  );
}

// import emailjs from '@emailjs/browser';
// import { useState } from 'react';
// import { supabase } from '../lib/supabase';
// import { Sparkles, Send } from 'lucide-react';

// export default function NoticeSender({ isAdmin }: { isAdmin: boolean }) {
//   const [noticeText, setNoticeText] = useState('');
//   const [targetGroup, setTargetGroup] = useState<'draw' | 'mutual' | 'all'>('draw'); // Target Selection State
//   const [sending, setSending] = useState(false);

//   const handleSendNotice = async () => {
//     if (!noticeText.trim()) {
//       alert('দয়া করে নোটিশের লেখা লিখুন।');
//       return;
//     }

//     setSending(true);
//     try {
//       // Query builder on target group selection
//       let query = supabase.from('profiles').select('full_name, email, member_type');
      
//       if (targetGroup !== 'all') {
//         query = query.eq('member_type', targetGroup);
//       }

//       const { data: profiles, error } = await query;

//       if (error) throw error;

//       if (!profiles || profiles.length === 0) {
//         alert('কোনো মেম্বার পাওয়া যায়নি।');
//         setSending(false);
//         return;
//       }

//       let successCount = 0;
//       let failCount = 0;

//       for (const member of profiles) {
//         if (member.email && member.email.trim() !== '') {
//           const templateParams = {
//             to_email: member.email.trim(),
//             to_name: member.full_name || 'Member',
//             message: noticeText,
//             name: member.full_name || 'Member',
//             email: member.email.trim(),
//           };

//           try {
//             await emailjs.send(
//               'service_74ow6sm',   // Service ID
//               'template_z8it6hm',   // Template ID
//               templateParams,
//               'SOirsDBfZZR5Khw4W'    // Public Key
//             );
//             successCount++;
//           } catch (singleErr) {
//             console.error(`Failed to send to ${member.email}:`, singleErr);
//             failCount++;
//           }
//         }
//       }

//       alert(`সফলভাবে ${successCount} জন মেম্বারের কাছে নোটিশ ইমেইল পাঠানো হয়েছে! ${failCount > 0 ? `(${failCount} টি ব্যর্থ হয়েছে)` : ''}`);
//       setNoticeText('');
//     } catch (err) {
//       console.error('Error sending notice:', err);
//       alert('ইমেইল পাঠাতে সমস্যা হয়েছে। কনসোল চেক করুন।');
//     } finally {
//       setSending(false);
//     }
//   };

//   if (!isAdmin) return null;

//   return (
//     <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm mt-6">
//       <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
//         <Sparkles className="w-5 h-5 text-indigo-600" />
//         মেম্বারদের জন্য নোটিশ পাঠান (Email)
//       </h3>

//       {/* Target Group Radio/Select Options */}
//       <div className="mb-4 flex items-center gap-6">
//         <span className="text-sm font-medium text-slate-700">প্রাপক নির্বাচন করুন:</span>
//         <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
//           <input
//             type="radio"
//             name="targetGroup"
//             value="draw"
//             checked={targetGroup === 'draw'}
//             onChange={() => setTargetGroup('draw')}
//             className="text-indigo-600 focus:ring-indigo-500"
//           />
//           Draw Members
//         </label>
//         <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
//           <input
//             type="radio"
//             name="targetGroup"
//             value="mutual"
//             checked={targetGroup === 'mutual'}
//             onChange={() => setTargetGroup('mutual')}
//             className="text-indigo-600 focus:ring-indigo-500"
//           />
//           Mutual Fund Members
//         </label>
//         <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
//           <input
//             type="radio"
//             name="targetGroup"
//             value="all"
//             checked={targetGroup === 'all'}
//             onChange={() => setTargetGroup('all')}
//             className="text-indigo-600 focus:ring-indigo-500"
//           />
//           Everyone (সবাইকে)
//         </label>
//       </div>

//       <textarea
//         value={noticeText}
//         onChange={(e) => setNoticeText(e.target.value)}
//         placeholder="এখানে আপনার নোটিশ লিখুন..."
//         className="w-full p-3 border border-slate-300 rounded-lg mb-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-slate-700"
//         rows={4}
//       />
//       <button
//         onClick={handleSendNotice}
//         disabled={sending}
//         className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-2"
//       >
//         <Send className="w-4 h-4" />
//         {sending ? 'পাঠানো হচ্ছে...' : 'ইমেইল পাঠান'}
//       </button>
//     </div>
//   );
// }