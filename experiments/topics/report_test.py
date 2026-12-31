import unittest
import report as app

def row(i, text='급식 가격', parent=None):
    return dict(comment_id=str(i), original_position=i, text=text, parent_id=parent)

class TestReport(unittest.TestCase):
    def test_root_order(self):
        data=dict(records=[row(2),row(3,parent='1'),row(1)])
        self.assertEqual([r['comment_id'] for r in app.roots(data)],['1','2'])

    def test_invalid(self):
        for rows in [[row(1),row(1)], [row(2),dict(row(1),discussion_id='a'),dict(row(3),discussion_id='b')], [{}]]:
            with self.assertRaises(ValueError):
                app.roots(dict(records=rows))

    def test_names(self):
        self.assertIsNone(app.rule(['급식','비용'],{}))
        self.assertIn('급식',app.rule(['급식 가격','급식 메뉴'],{'급식':2}))

    def test_evidence(self):
        self.assertIsNone(app.check_name({'name':'unsupported','quotes':['a','x']},['abc','def']))
        self.assertEqual(app.check_name({'name':'교통 문제','quotes':['통학','교통']},['통학 시간','교통 비용']), '교통 문제')

    def test_safe_script_data(self):
        self.assertNotIn('<',app.safe({'text':'</script><img src=x>'}))

if __name__=='__main__':
    unittest.main()
