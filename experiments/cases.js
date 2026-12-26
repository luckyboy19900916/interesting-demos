// Classic script so the prototypes also work when opened from disk. The Node builders use the same records.
const prototypes = {
  day: {
    heading:'会议室时间轴',
    use:'用时间轴选房，遇到冲突后直接改订隔壁。', moment:24.3,
    method:'手绘楼层、镜头移动与预约区间判断', source:'daylight.js', at:'function reserve()',
    skills:['app-design-pipeline'],
    checkResult:'三层 14 间逐一点击。桌面和窄屏验证 09:34–09:49 短会，刷新后从楼层热力图点入查单并撤销。',
    next:'导入真实楼层图，用两台设备同时提交同一时段，检查冲突与撤销。',
    category:'App 开发   /   数据与信息展示',
    credit:'@leoglisteningx  ·  会议室占用时间轴',
    post:'https://x.com/leoglisteningx/status/2136326944614727907',
    site:'https://app.teable.ai/t/tplFUnI3my3t081at6h',
    how:'拖动太阳或时间线。14:00 点 2703 预约，冲突后改订隔壁 2702。左侧叠层键查看三层空闲情况，Room view 放大房间。',
    keys:'← → 调时间　↑ ↓ 换楼层　空格播放　1–5 选房　Enter 确认　Esc 返回',
    marks:[[13,'全层','09:30 两间空闲、三间使用中。核对工位、会议室和下方时间块。'],[17.3,'讲解','2702 的会议到 11:30。点房间查看，或点 Back 回到楼层。'],[24.3,'冲突','14:00 的 2703 已占用。等 Nina 指向旁边，点 2702，保留原时段提交。'],[33,'11:00','11:00 三间空闲、两间使用中。'],[37.8,'三层','15:00 共 8 间空闲、6 间使用中。点楼层或在热力图上拖动查看。'],[43,'夜景','19:33 仅 2706 在使用。时间表收起后，把指针移回下方即可展开。']],
    rating:'三层预约可操作',
    result:'人物、房间提示、逐室日程和楼层使用率使用同一份数据。可在右侧填写主题和姓名，冲突后直接换房，再查看、取消预约。',
    gap:'楼层为手工编排，未接入平面图自动识别或多人预约服务。手动预约保存在当前浏览器，时间标记与演示使用独立示例状态。'
  },
  ticket: {
    heading:'晚风到岸',category:'App 开发   /   交互动效',
    use:'在展开途中接手，双指旋转收起，保留角度。', moment:7.6,
    method:'单张票面的阻尼动画与双指锚点切换', source:'ticket.js', at:'function move(p)',
    skills:['screen-motion-qa'],
    checkResult:'在第 1、4、8、18、40 帧按住，位姿冻结。移开一指、取消、连续反向和减少动态效果均可收尾。',
    next:'在实体手机上比较边缘返回手势、触控延迟和单指倾斜灵敏度。',
    credit:'@philipcdavis  ·  面板展开中接手拖转',
    post:'https://x.com/philipcdavis/status/1516445200213716996',
    how:'点票价展开，双指旋转并上推。鼠标斜向上拖也能转动。松手保留倾斜，再点票价展开回正。可先开启慢动作，途中按住接手。',
    keys:'Enter 展开或收起　S 慢放　M 减少动态　Esc 收起',
    marks:[[1.5,'票价','暗底只留票价，观察同一张卡片从价签到明细的过渡。'],[3.1,'展开','票价始终可读。先出现按钮底色，再显示航程和按钮文字。'],[5.1,'明细','船票完全展开。按住拖动，或点绿色按钮慢放收起。'],[7.25,'接手','双指上推时明细先退出，价格仍可读。抬起一指后可继续拖。'],[7.6,'旋转','双指绕中点转动，价签跟随触点。试试从这里斜向上拖动。'],[8.5,'松手','价签继续收起并保留约 83° 的角度，再次展开时回正。']],
    rating:'手势逻辑可复用',
    result:'价签可在过渡途中接手。抬起一指会重新计算锚点，收起后保留旋转，重新展开可阅读。演示在 8.5 秒和 10.5 秒均保留约 83°。',
    gap:'原片展示价签，本仓使用船票。阻尼系数和单指倾斜由本仓选择，未验证原作者的算法或真机手感。'
  },
  game: {
    heading:'琉璃潮汐', category:'游戏开发   /   核心玩法',
    use:'从一颗球打到密集连锁，观察落球和清屏节奏。', moment:30.5,
    method:'固定步长碰撞、分裂条件与落球提示', source:'shards.js', at:'function hit(b,i)',
    skills:['game-feel-juice-opt'],
    checkResult:'居中演示清屏前 1,712 个运行帧，含 638 帧超过 15 球，提示文字均在球场外。另测暂停、后台冻结、失败与重开。',
    next:'让新玩家独立触发首次分裂，记录对落球光圈的理解和剩余 105 块时的收尾体验。',
    credit:'@python_spaces  ·  多球破砖与清屏节奏',
    post:'https://x.com/python_spaces/status/2136519393626722422',
    site:'https://afizs.github.io/ai-space/games/gatecrash',
    how:'在海面拖动，松开发球。再按住左右滑动，用挡板中部接球。热身满 10 秒后可触发分裂。青色十字加球，金色亮点加宽挡板。亮圈标出靠近挡板的落球。五次发球共用清除进度。',
    keys:'方向键移动　空格发球或继续　P 暂停　R 重开',
    marks:[[10.5,'单球','原片和原型在 10.5 秒都是单球。对照反弹、残影和挡板。'],[15.5,'分裂','原片第 15.5 秒有 16 球，原型发球后第 15.5 秒有 13 球。对照出射方向和破坏范围。'],[30.5,'连锁','原片第 30.5 秒有 41 球。原型在 22.9 秒有 48 球，连锁更集中。看看球、剩余目标和挡板是否容易分辨。'],[35.5,'收尾','原片剩 16 块。原型发球后 25.4 秒剩 20 块，最后 105 块给居中回球加瞄准辅助。']],
    rating:'整局可玩，手感待测',
    result:'浏览器按画面跟球，首次发球清除全部 1,249 块，结算 35.7 秒、峰值 40 球。另用固定脚本居中发球，每 100 毫秒跟球时为 28.6 秒、峰值 48 球。15 个位置各测三种输入，两组跟球各清屏 15 局，固定挡板全部失败。',
    gap:'对照分裂、清屏和重开。原片使用圆形窄口，本仓采用开放海面、五次机会和收尾辅助，难度和时长不能直接对等。'
  }
};
for(const [key,item] of Object.entries(prototypes)){
  item.id=item.post.split('/').at(-1);
  item.entry=key==='day'?'office.html':'index.html?solo#'+key;
  item.compare='index.html?mark='+item.moment+'#'+key;
  item.preview='preview/'+key+'.webp';
}
if(typeof module!=='undefined')module.exports=prototypes;
