import unittest

from chatbots.agents.langgraph_workflow import DiscountMateLangGraphWorkflow
from chatbots.schemas.agent import ChatbotMessageRequest


class TestBrandProductExtraction(unittest.TestCase):

    def setUp(self):
        self.workflow = DiscountMateLangGraphWorkflow(
            enable_llm_planning=False
        )

    def check_search(self, message, expected_product, expected_brand):
        request = ChatbotMessageRequest(
            session_id="dl07-t2-test",
            message=message,
        )

        tool_call = self.workflow._heuristic_plan(request)

        self.assertEqual(tool_call.tool, "search_products")
        self.assertEqual(
            tool_call.arguments.get("product_name"),
            expected_product,
        )
        self.assertEqual(
            tool_call.arguments.get("brand"),
            expected_brand,
        )

    def test_cadbury_freddo(self):
        self.check_search("Find Cadbury Freddo", "Freddo", "Cadbury")

    def test_lowercase(self):
        self.check_search("Find cadbury freddo", "freddo", "Cadbury")

    def test_nestle_kitkat(self):
        self.check_search("Find Nestle KitKat", "KitKat", "Nestle")

    def test_cadbury_dairy_milk(self):
        self.check_search("Find Cadbury Dairy Milk", "Dairy Milk", "Cadbury")

    def test_existing_product_search(self):
        self.check_search("Find Freddo", "Freddo", None)

    def test_unknown_product(self):
        self.check_search("Find XYZ123", "XYZ123", None)


if __name__ == "__main__":
    unittest.main(verbosity=2)