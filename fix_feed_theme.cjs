const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// CrewFeedView
const oldFeedView = `  if (loading) return (
    <div className="flex justify-center p-12">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full" />
    </div>
  );

  if (posts.length === 0) return (
    <div className="p-12 text-center py-20">
      <div className="w-20 h-20 bg-neutral-100 rounded-[32px] flex items-center justify-center mx-auto mb-6 shadow-inner">
        <Camera className="text-neutral-300" size={40} />
      </div>
      <h3 className="text-xl font-bold text-neutral-900 mb-2">아직 등록된 러닝 기록이 없습니다.</h3>
      <p className="text-neutral-500 text-sm font-medium">런닝을 완료하고 첫 인증샷을 남겨보세요!</p>
    </div>
  );`;

const newFeedView = `  if (loading) return (
    <div className="flex justify-center p-12">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
    </div>
  );

  if (posts.length === 0) return (
    <div className="p-12 text-center py-20">
      <div className="w-20 h-20 bg-white/5 rounded-[32px] flex items-center justify-center mx-auto mb-6 shadow-inner">
        <Camera className="text-white/20" size={40} />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">아직 등록된 러닝 기록이 없습니다.</h3>
      <p className="text-white/50 text-sm font-medium">런닝을 완료하고 첫 인증샷을 남겨보세요!</p>
    </div>
  );`;

content = content.replace(oldFeedView, newFeedView);

// PostCard styling
const oldPostCard1 = `      className="bg-white rounded-3xl border border-neutral-100 shadow-sm overflow-hidden relative z-0"`;
const newPostCard1 = `      className="bg-white/5 rounded-3xl border border-white/10 shadow-sm overflow-hidden relative z-0"`;
content = content.replace(oldPostCard1, newPostCard1);

const oldPostCard2 = `      <div className="p-4 flex items-center justify-between border-b border-neutral-50 relative z-10">`;
const newPostCard2 = `      <div className="p-4 flex items-center justify-between border-b border-white/5 relative z-10">`;
content = content.replace(oldPostCard2, newPostCard2);

const oldPostCard3 = `            <p 
              className="text-sm font-bold cursor-pointer hover:underline"`;
const newPostCard3 = `            <p 
              className="text-sm font-bold text-white cursor-pointer hover:underline"`;
content = content.replace(oldPostCard3, newPostCard3);

const oldPostCard4 = `        <p className="text-neutral-800 leading-relaxed mb-4">{post.content}</p>`;
const newPostCard4 = `        <p className="text-white/90 leading-relaxed mb-4">{post.content}</p>`;
content = content.replace(oldPostCard4, newPostCard4);

const oldPostCard5 = `          <div className="mb-4 rounded-3xl overflow-hidden border border-neutral-100 shadow-sm">`;
const newPostCard5 = `          <div className="mb-4 rounded-3xl overflow-hidden border border-white/10 shadow-sm">`;
content = content.replace(oldPostCard5, newPostCard5);

const oldPostCard6 = `          <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">`;
const newPostCard6 = `          <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center shadow-sm">`;
content = content.replace(oldPostCard6, newPostCard6);

const oldPostCard7 = `              <p className="text-lg font-bold">{post.runData.distance.toFixed(2)} km</p>`;
const newPostCard7 = `              <p className="text-lg font-bold text-white">{post.runData.distance.toFixed(2)} km</p>`;
content = content.replace(oldPostCard7, newPostCard7);

const oldPostCard8 = `        <div className="flex items-center gap-6 pt-4 border-t border-neutral-50">`;
const newPostCard8 = `        <div className="flex items-center gap-6 pt-4 border-t border-white/5">`;
content = content.replace(oldPostCard8, newPostCard8);

const oldPostCard9 = `            <span className="text-sm font-bold">{likedBy.length}</span>`;
const newPostCard9 = `            <span className="text-sm font-bold text-white">{likedBy.length}</span>`;
content = content.replace(oldPostCard9, newPostCard9);

fs.writeFileSync('src/App.tsx', content);
console.log("Feed theme patched!");
