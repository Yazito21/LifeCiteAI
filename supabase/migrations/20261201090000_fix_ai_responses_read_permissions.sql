-- Restrict response visibility to authorised project members while allowing read-only access.
-- This policy does not grant INSERT, UPDATE, or DELETE permissions.
DROP POLICY IF EXISTS "ai responses readable by authenticated users" ON public.ai_responses;
CREATE POLICY "ai responses readable by project members"
ON public.ai_responses
FOR SELECT
TO authenticated
USING (public.is_project_member(project_id));