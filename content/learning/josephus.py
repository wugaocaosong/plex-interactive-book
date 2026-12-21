"""Two authored pages following section 4.3. Keep the original reading anchors."""

PEOPLE = ''.join(
    f'<div class="josephus-book-person person-{n}">'
    f'<span class="josephus-book-avatar" style="background-image: url(\'/assets/lab/josephus-person-{n}.png\')"></span>'
    f'<b>{n}</b></div>'
    for n in range(1, 8)
)

PAGES = [
    ('josephus', '动手实验：约瑟夫环',
     '<h1 data-block="josephus-title">星舰探险 · 最后的席位</h1>'
     '<p data-block="josephus-intro">7 名探险员围成一圈。小 E 从 1 号开始报数，每数到 <strong>3</strong>，'
     '就有一人登上救援艇离开。报数持续进行，直到只剩一人。</p>'
     '<div class="josephus-book-diagram" data-block="josephus-diagram" role="img" aria-label="7 位探险员围成一圈，依次编号 1 到 7">'
     f'<div class="josephus-book-orbit"></div>{PEOPLE}</div>'
     '<p data-block="josephus-question"><strong>最后留下的是几号探险员？</strong></p>'
     '<div class="activity-invitation monty-rules-cta" data-block="josephus-cta">'
     '<button class="monty-prize-cta" data-action="josephus-lab">进入约瑟夫环实验</button></div>'),
    ('josephus-code', '用 Python 找到留下的人',
     '<h1 data-block="josephus-code-title">让 Python 找到最后的探险员</h1>'
     '<p data-block="josephus-code-intro">刚才 7 位探险员依次报数，数到 3 的人离开。'
     '现在只填一个数字，让程序按同样的规则找出最后留下的人。</p>'
     '<pre data-block="josephus-code-example"><code class="language-python">'
     'people = list(range(1, 8))\n'
     'index = 0\n'
     'while len(people) &gt; 1:\n'
     '    index = (index + ____) % len(people)\n'
     '    print("离开：", people.pop(index))\n'
     'print("留下：", people[0])</code></pre>'
     '<p data-block="josephus-code-hint">提示：从当前位置往后数到第 3 个人，需要前进几格？</p>'
     '<div class="activity-invitation monty-rules-cta monty-code-cta" data-block="josephus-code-cta">'
     '<button class="monty-prize-cta" data-action="josephus-code">点进去写代码</button></div>'),
]
