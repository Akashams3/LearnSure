from app.models.project_verify.project_context import ProjectContext


class ContextBuilderService:

    def _with_line_numbers(self, content: str) -> str:
        lines = content.splitlines()
        return "\n".join(f"L{idx + 1}: {line}" for idx, line in enumerate(lines))

    def process(self, context: ProjectContext) -> ProjectContext:

        if not context.deeply_ranked_files:
            raise ValueError("No deeply ranked files found for context building.")

        structured_files = []
        raw_files_map = {}
        for file in context.deeply_ranked_files:
            raw_files_map[file.path] = file.content
            structured_files.append(
                {
                    "file_name": file.name,
                    "path": file.path,
                    "score": file.deep_score,
                    "reasons": file.deep_reasons,
                    "content": self._with_line_numbers(file.content),
                }
            )

        llm_context = {
            "project_title": context.project_title,
            "project_description": context.project_description,
            "project_outcomes": context.project_outcomes,
            "files": structured_files,
            "summary_instructions": {
                "task": "Analyze the project and extract skills, evaluation report, line-referenced interview questions with reference answers, strengths, and gaps.",
                "rules": [
                    "Use only provided files and line numbers (L1, L2, ...)",
                    "Do not assume missing files",
                    "Base reasoning on actual code",
                    "Extract real frameworks and technologies",
                ],
            },
        }

        context.metadata["llm_context"] = llm_context
        context.metadata["raw_files_map"] = raw_files_map
        context.metadata["files_for_llm"] = len(structured_files)
        return context
