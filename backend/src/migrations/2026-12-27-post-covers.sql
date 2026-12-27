-- A post written after launch took one of the old photos as its cover.
update posts set cover_url = '/photos/space/desk-rows.jpg', updated_at = now() where cover_url = '/photos/w2g/Branch2-9.jpg';
