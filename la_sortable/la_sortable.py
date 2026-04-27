import pkg_resources
import json
import random
from xblock.core import XBlock
from xblock.fields import Scope, String, Dict, Float, Boolean, List
from xblock.fragment import Fragment


class SortableXBlock(XBlock):
    display_name = String(
        display_name="Display Name",
        help="The name students see.",
        default="Sắp xếp đúng thứ tự",
        scope=Scope.settings,
    )

    question_text = String(
        display_name="Question Text",
        help="The question or instruction for the learner.",
        default="",
        scope=Scope.settings,
    )

    # Danh sách items theo thứ tự ĐÚNG (correct order).
    # Format: {"items": [{"id": 1, "text": "Bước 1"}, {"id": 2, "text": "Bước 2"}]}
    sortable_data = Dict(
        display_name="Sortable Data Configuration",
        help="JSON holding the sortable items in correct order.",
        default={"items": []},
        scope=Scope.settings,
    )

    score = Float(
        default=0.0,
        scope=Scope.user_state,
    )

    completed = Boolean(
        default=False,
        scope=Scope.user_state,
    )

    has_score = True
    icon_class = 'problem'

    def resource_string(self, path):
        """Đọc file tài nguyên (HTML/JS/CSS)."""
        data = pkg_resources.resource_string(__name__, path)
        return data.decode("utf8")

    def student_view(self, context=None):
        """
        Dành cho LMS hoặc Studio Preview.
        Game này được render hoàn toàn bằng FE 5173.
        """
        html = """
        <div style="padding: 20px; text-align: center; background: #f0f0f0; border-radius: 8px;">
            <h3>{display_name}</h3>
            <p><i>⚠️ Bài tập này được thiết kế để hiển thị trên App React Frontend.</i></p>
            <p>Vui lòng xem trước trên hệ thống Frontend 5173.</p>
        </div>
        """.format(display_name=self.display_name)
        return Fragment(html)

    def studio_view(self, context=None):
        """
        Giao diện CMS dành cho mentor nhập danh sách items.
        """
        html = self.resource_string("static/html/studio_view.html")
        data_json = json.dumps(self.sortable_data).replace("'", "&#39;")
        frag = Fragment(html.format(
            self=self,
            data_json=data_json,
            question_text=self.question_text or ""
        ))
        frag.add_javascript(self.resource_string("static/js/studio_view.js"))
        frag.initialize_js('SortableStudioView')
        return frag

    @XBlock.json_handler
    def studio_submit(self, data, suffix=''):
        """
        Tiếp nhận Data từ Studio và lưu vào MongoDB.
        """
        display_name = data.get('display_name')
        if display_name is not None:
            self.display_name = display_name

        question_text = data.get('question_text')
        if question_text is not None:
            self.question_text = question_text

        sortable_data_json = data.get('sortable_data')
        if sortable_data_json is not None:
            try:
                parsed_data = json.loads(sortable_data_json)
                self.sortable_data = parsed_data
            except ValueError:
                return {"result": "error", "message": "Sai định dạng JSON."}

        return {"result": "success"}

    def student_view_data(self, context=None):
        """
        Output cho API /api/courses/v1/blocks/ (Sử dụng bởi FE React).
        Items được xáo trộn ngẫu nhiên. Thứ tự đúng KHÔNG được gửi xuống FE.
        """
        items = self.sortable_data.get("items", [])

        # Tạo bản sao và xáo trộn
        shuffled_items = []
        for item in items:
            shuffled_items.append({
                "id": item.get("id"),
                "text": item.get("text", "")
            })

        random.shuffle(shuffled_items)

        out_data = {
            "display_name": self.display_name,
            "question_text": self.question_text,
            "completed": self.completed,
            "score": self.score,
            "items": shuffled_items,
        }

        return out_data

    @XBlock.json_handler
    def submit_answers(self, data, suffix=''):
        """
        Chấm điểm. React gửi payload: {"answer": [3, 1, 2]}
        So sánh thứ tự id với thứ tự gốc trong sortable_data.items.
        """
        student_answer = data.get("answer", [])
        correct_items = self.sortable_data.get("items", [])

        # Lấy thứ tự id đúng
        correct_order = []
        for item in correct_items:
            correct_order.append(item.get("id"))

        # So sánh
        is_correct = True
        if len(student_answer) != len(correct_order):
            is_correct = False
        else:
            for i in range(len(correct_order)):
                if student_answer[i] != correct_order[i]:
                    is_correct = False
                    break

        if is_correct:
            if not self.completed:
                self.completed = True
                self.score = 1.0
                self.runtime.publish(self, 'grade', {'value': 1.0, 'max_value': 1.0})
            return {"status": "correct", "message": "Chúc mừng! Bạn đã sắp xếp đúng thứ tự."}
        else:
            return {"status": "incorrect", "message": "Sai thứ tự, vui lòng thử lại."}
